(() => {
  // ---------- state ----------
  let cuentas = [];   // {id, nombre, inicial, moneda:'PEN'|'USD'}
  let metas = [];     // {id, nombre, objetivo, ahorrado}  (soles)
  let limites = {};   // {Categoria: monto mensual en soles}
  let deudas = [];     // v31: me deben / debo {id, tipo, quien, monto, cur, ts, tel, nota, pagado, cerrada}
  let presupuesto = 0; // v30: gasto máximo del mes (soles); 0 = sin presupuesto
  let fijos = [];     // pagos fijos: {id, nombre, monto, cur, dia, cuenta, tipo, cat, last}
  let movs = [];
  let notas = [];     // mensajes del chat: {id: "n…", ts, texto, fotos: [claves de fotos en este equipo]}
  let tc = null;      // {valor, fecha, fuente}
  let libros = [{ id: "principal", nombre: "Personal" }];   // recuentos
  let activo = "principal";
  let data = {};      // recuento id -> {cuentas, metas, limites, movs}
  try { activo = localStorage.getItem("caja-libro") || "principal"; } catch (e) {}
  let ephemeral = [];
  let store = null;
  let pendingReset = false, pendingDelete = null, pendingText = null, pendingDebt = null;
  let sel = "all";
  let vista = "inicio", chatDesde = 0, porVer = "";   // v91: abre en Inicio; cada tarjeta abre su cuenta
  try { sel = localStorage.getItem("caja-sel") || "all"; } catch (e) {}

  const $ = (id) => document.getElementById(id);
  let tema = "oscuro"; try { tema = localStorage.getItem("caja-tema") || "oscuro"; } catch (e) {}
  let tono = "verde"; try { tono = localStorage.getItem("caja-tono") || "verde"; } catch (e) {}
  function applyTema() {
    const r = document.documentElement;
    if (tono === "azul") r.dataset.tono = "azul"; else delete r.dataset.tono;
    if (tema === "claro") r.dataset.theme = "light"; else if (tema === "oscuro") r.dataset.theme = "dark"; else r.dataset.theme = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    const light = tema === "claro" || (tema === "auto" && matchMedia("(prefers-color-scheme: light)").matches);
    const mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.content = light ? (tono === "azul" ? "#f1f4f9" : "#f5f6f4") : (tono === "azul" ? "#0a1018" : "#0b1d16");
  }
  applyTema();
  setTimeout(() => document.documentElement.classList.add("caja-ready"), 1500);
  try { matchMedia("(prefers-color-scheme: light)").addEventListener("change", applyTema); } catch (e) {}
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SYM = { PEN: "S/", USD: "US$" };
  const sinSol = (v, c) => (c === "USD" ? "US$ " : "") + num(v);
  const num = (n) => (Math.round(n * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt = (n, cur = "PEN") => (n < 0 ? "−" : "") + SYM[cur] + " " + num(Math.abs(n));
  const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
  const words = (s) => " " + norm(s).replace(/[^a-z0-9ñ ]/g, " ").replace(/\s+/g, " ").trim() + " ";
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const acc = (id) => cuentas.find((c) => c.id === id);
  const accName = (id) => (acc(id) || { nombre: "Cuenta borrada" }).nombre;
  const accCur = (id) => (acc(id) || { moneda: "PEN" }).moneda;
  const newId = (p = "c") => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const rate = () => (tc && tc.valor > 0 ? tc.valor : null);
  const toPEN = (v, cur) => (cur === "USD" ? v * (rate() || 0) : v);
  const convert = (v, from, to) => { if (from === to) return v; const r = rate(); if (!r) return null; return from === "USD" ? v * r : v / r; };
  const libro = (id) => libros.find((l) => l.id === id);
  // a recuento named in the text: full name first, then a partial match ("viaje" -> "Viaje a Cusco")
  function libroIn(text) {
    const exact = namesIn(text, libros)[0];
    if (exact) return exact;
    const q = norm(text).replace(/^(el|la|recuento|caja)\s+/, "");
    if (q.length < 3) return undefined;
    const hit = libros.find((l) => norm(l.nombre).includes(q)) || libros.find((l) => q.includes(norm(l.nombre).split(" ")[0]));
    return hit && hit.id;
  }
  function syncActive() { data[activo] = { cuentas, metas, limites, fijos, movs, notas, presupuesto, deudas }; }
  function loadActive() {
    if (!libro(activo)) activo = libros[0].id;
    const d = data[activo] || { cuentas: [], metas: [], limites: {}, fijos: [], movs: [], notas: [] };
    cuentas = d.cuentas; metas = d.metas; limites = d.limites; fijos = d.fijos || []; movs = d.movs; notas = d.notas || []; presupuesto = d.presupuesto || 0; deudas = d.deudas || [];
    if (activo === "principal") adoptOrphans();
  }
  // run fn with another recuento's state loaded, then restore the active one
  function withLibro(id, fn) {
    syncActive(); const keep = activo; activo = id; loadActive();
    try { return fn(); } finally { syncActive(); activo = keep; loadActive(); }
  }
  const pickBy = (arr, seed) => arr[Math.abs(Math.floor(seed)) % arr.length];
  const monthStart = (t = Date.now()) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
  const daysLeft = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1; };

  // ---------- categories ----------
  // last errors, kept on this device only (menu → "Copiar informe de errores") to find rare bugs
  function logErr(e) {
    try {
      const m = String((e && (e.stack || e.message)) || e || "").slice(0, 400); if (!m || /ResizeObserver|Script error|AbortError/.test(m)) return;
      const l = JSON.parse(localStorage.getItem("caja-errlog") || "[]"); l.push({ t: new Date().toISOString(), v: 34, m }); localStorage.setItem("caja-errlog", JSON.stringify(l.slice(-25)));
    } catch (er) {}
  }
  window.addEventListener("error", (e) => logErr(e.error || e.message));
  window.addEventListener("unhandledrejection", (e) => logErr(e.reason));
  const CATS = [
    ["Servicios", "💡", "luz agua internet cable gas telefono celular recarga movistar claro entel bitel sedapal enel calidda plan"],
    ["Viajes", "✈️", "hotel hostal hospedaje airbnb vuelo vuelos avion aereo latam sky jetsmart booking tour excursion"],
    ["Transporte", "🚕", "taxi taxis uber cabify didi indriver bus combi pasaje pasajes gasolina grifo metropolitano peaje cochera estacionamiento corredor"],
    ["Comida", "🍔", "menu almuerzo cena desayuno pizza pollo polleria chifa comida restaurante cafe rappi pedidosya ceviche hamburguesa lonche salchipapa delivery sanguche anticuchos kfc bembos"],
    ["Mercado", "🛒", "pan panaderia panetón paneton super supermercado mercado plaza vea tottus wong metro bodega tienda tiendita abarrotes viveres makro mass oxxo tambo"],
    ["Casa", "🏠", "alquiler renta depa departamento cuarto mantenimiento jato"],
    ["Suscripciones", "📺", "netflix spotify disney hbo max prime youtube icloud chatgpt claude xbox playstation psn gamepass gpt openai claude canva office"],
    ["Salud", "💊", "farmacia inkafarma mifarma doctor doctora clinica medicina medicinas medico medica cita consulta analisis dentista hospital seguro gimnasio gym smartfit proteina"],
    ["Salidas", "🍻", "cine chelas cerveza chela salida concierto juerga tono bar discoteca previa trago tragos karaoke teatro entrada entradas obra show"],
    ["Compras", "👟", "ropa zapatillas polo regalo amazon falabella ripley oechsle saga aliexpress temu"],
    ["Gaming", "🎮", "juego juegos steam ps5 nintendo skins pase fortnite valorant"],
    ["Educación", "📚", "curso universidad libro libros pension matricula udemy platzi certificacion"],
    ["Deudas", "💳", "tarjeta prestamo cuota deuda credito"],
    ["Familia", "👪", "familia mama mami mamita mamá papa papi papito madre padre tia tio tias tios tita tito hermano hermana hermanos hermanas abuela abuelo abuelita abuelito prima primo primos hijo hija hijos sobrino sobrina suegra suegro esposa esposo"],
  ].map(([n, e, w]) => ({ n, e, w: w.split(" ") }));
  function catOf(desc, tipo) {
    if (tipo === "in") return "Ingreso";
    const ws = norm(desc).split(/[^a-z0-9ñ]+/).filter(Boolean);
    for (const k of Object.keys(limites || {})) if (ws.includes(norm(k))) return k;
    // the first word that names a category decides ("taxi a casa" → Transporte, not Casa)
    for (const w of ws) for (const c of CATS) if (c.n !== "Familia" && (norm(c.n) === w || c.w.includes(w))) return c.n;
    const learned = learnedCat(desc); if (learned) return learned;
    const fam = CATS.find((c) => c.n === "Familia"); if (fam && ws.some((w) => w === "familia" || fam.w.includes(w))) return "Familia";
    return "Otros";
  }
  // same person or same description as an earlier expense → same category (only if that one wasn't "Otros")
  const catKey = (d) => norm(String(d || "")).replace(/^(?:yape|plin|bcp|interbank|bbva|scotiabank|voucher|transferencia|pago)\s+(?:a|de)\s+/, "").split(/\s+-\s+/)[0].trim();
  function learnedCat(desc) {
    try {
      const k = catKey(desc); if (!k || k.length < 3 || typeof movs === "undefined" || !movs) return null;
      let best = null;
      for (const m of movs) if (m.tipo === "out" && m.cat && !/^(Otros|Ingreso|Transferencia|Préstamo)$/.test(m.cat) && catKey(m.desc) === k && (!best || m.ts > best.ts)) best = m;
      return best ? best.cat : null;
    } catch (e) { return null; }
  }
  const catEmoji = (n) => n === "Préstamo" ? "🤝" : n === "Ingreso" ? "💸" : n === "Transferencia" ? "🔁" : ((CATS.find((c) => c.n === n) || {}).e || "🧾");
  const CICO = { Comida: "M7 3v7M4.5 3v4.5a2.5 2.5 0 0 0 5 0V3M7 10v11M17 21v-8M17 13c-3 0-3-10 0-10z", Transporte: "M4 16v-4l2.200-5.5h11.600L20 12v4zM4 12h16M6.5 16v2.5M17.5 16v2.5", Mercado: "M3 4h2.5l2.200 11h9.800L20 7.5H6.5M9 19.5h.01M16.5 19.5h.01", Servicios: "M13 3L5 13.5h6L10 21l8-10.5h-6z", Suscripciones: "M4 5h16v12H4zM8.5 21h7M10.5 8.5l4 2.5-4 2.5z", Salidas: "M5 4h14l-7 8zM12 12v8M8 20h8", Compras: "M5 8h14l1 13H4zM8.5 10V7a3.5 3.5 0 0 1 7 0v3", Casa: "M4 11l8-7 8 7v9h-5.5v-6h-5v6H4z", Salud: "M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z", Viajes: "M21 3L3 10.5l7 3.5 3.5 7zM10 14l5-5", Gaming: "M7 7h10a5 5 0 0 1 4.5 7.5c-1 3-3.5 3-5 .5h-9c-1.5 2.5-4 2.5-5-.5A5 5 0 0 1 7 7zM7.5 9.5v4M5.5 11.5h4M16.5 11.5h.01", "Educación": "M2.5 9L12 4.5 21.5 9 12 13.5zM6.5 11v5c0 1.200 2.5 2.5 5.5 2.5s5.5-1.300 5.5-2.5v-5", Deudas: "M3 6h18v12.5H3zM3 10.5h18M6.5 15h4", Familia: "M8.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-4 2.5-6 6.5-6s6.5 2 6.5 6M16 4.5a3.300 3.300 0 0 1 0 6.300M18 14.5c2.5.7 4 2.5 4 5.5", "Préstamo": "M4 8h14l-3.5-3.5M20 16H6l3.5 3.5", Transferencia: "M4 8h14l-3.5-3.5M20 16H6l3.5 3.5", Ingreso: "M12 4v12M6.5 11l5.5 5.5 5.5-5.5M5 20.5h14", Otros: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9.5 8h5M9.5 12h5" };
  const catIco = (n) => `<svg class="ci" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${CICO[n] || CICO.Otros}"/></svg>`;
  const catTono = (n) => (n === "Ingreso" ? "#86d6a5" : n === "Transferencia" || n === "Préstamo" ? "#8ccfff" : CAT_COL[n] || "#d9b76c");
  function catFromWord(w) {
    const n = norm(w);
    const c = CATS.find((c) => norm(c.n) === n || norm(c.n).startsWith(n) || c.w.includes(n));
    return c ? c.n : n === "otros" ? "Otros" : null;
  }

  // ---------- parsing ----------
  function parseAmount(raw) {
    let s = raw.replace(/\s/g, "");
    const hasC = s.includes(","), hasD = s.includes(".");
    if (hasC && hasD) {
      const dec = s.lastIndexOf(",") > s.lastIndexOf(".") ? "," : ".";
      s = s.split(dec === "," ? "." : ",").join("").replace(dec, ".");
    } else if (hasC || hasD) {
      const sep = hasC ? "," : ".";
      const parts = s.split(sep);
      const thousands = parts.length > 2 || (parts.length === 2 && parts[1].length === 3);
      s = thousands ? parts.join("") : parts.join(".");
    }
    return parseFloat(s);
  }
  const NUM = /(\d[\d.,]*(?:\s\d{3})*)\s*(k|mil\b|lucas?\b)?/i;
  // pick the amount: the number next to a currency mark wins, otherwise the largest one
  function amountIn(t) {
    const src = t.replace(/\bps5\b/gi, " ");
    const re = /(s\/\.?\s*|us\$\s*|\$\s*)?(\d[\d.,]*(?:\s\d{3})*)\s*(k\b|mil\b|lucas?\b|soles?\b|d[oó]lares?\b|usd\b)?/gi;
    let best = null, mk;
    while ((mk = re.exec(src))) {
      let v = parseAmount(mk[2]);
      if (mk[3] && /^(k|mil)/i.test(mk[3])) v *= 1000;
      if (!isFinite(v) || v <= 0) continue;
      if (/^\s*%/.test(src.slice(mk.index + mk[0].length))) continue;
      const tagged = !!(mk[1] || mk[3]);
      const c = { v, raw: mk[0].trim(), tagged };
      if (!best || (tagged && !best.tagged) || (tagged === best.tagged && v > best.v)) best = c;
    }
    return best;
  }
  function curIn(t) {
    const l = norm(t);
    if (/us\$|\busd\b|\bdolar(es)?\b|(^|[^s\/])\$/.test(l)) return "USD";
    if (/s\/|\bsoles?\b|\bpen\b|\blucas?\b/.test(l)) return "PEN";
    return null;
  }
  const CUR_WORDS = /(?<![\p{L}])(en\s+)?(d[oó]lares|d[oó]lar|usd|soles|sol|pen|lucas|luca)(?![\p{L}])/giu;
  const stripCur = (s) => s.replace(/us\$|s\/\.?|\$/gi, " ").replace(CUR_WORDS, " ");
  const IN_WORDS = /\b(deposit\w*|cobr[éeoa]\w*|recib\w*|ingres\w*|me pagaron|me pagó|me pago|entr[óo]|sueldo|salario|quincena|ganancia|gané|gane|me dieron|me transfirieron|me yapearon|me plinearon|me devolvieron|abono|cachuelo)/i;
  const TR_WORDS = /\b(pas[ée]|pasar|transfer\w*|transfier\w*|mov[ií]|mover|traspas\w*|cambi[ée])\b/i;
  const INI_WORDS = /\b(saldo inicial|inicial|empiezo con|comienzo con|tengo)\b/i;
  const FILLER = /(?<![\p{L}\d])(se\s+pag[óo]|pagu[ée]|pag[óo]|pago|gast[ée]|gast[óo]|gasto|compr[ée]|compr[óo]|compra|yape[ée]|plin[ée]|deposit\w*|me\s+pagaron|me\s+pag[óo]|cobr[ée]\w*|recib\w*|ingres\w*|entr[óo]|me\s+dieron|me\s+transfirieron|me\s+yapearon|me\s+plinearon|me\s+devolvieron|abono|un|una|el|la|los|las|de|del|desde|en|por|para|con|a|al|monto|k|mil|hoy|ayer|me|se|cuenta)(?![\p{L}\d])/giu;

  function namesIn(text, list) {
    const t = words(text);
    const hits = [];
    for (const c of [...list].sort((a, b) => b.nombre.length - a.nombre.length)) {
      const n = words(c.nombre);
      const i = t.indexOf(n);
      if (i >= 0 && !hits.some((h) => i < h.i + h.len && h.i < i + n.length)) hits.push({ id: c.id, i, len: n.length });
    }
    return hits.sort((a, b) => a.i - b.i).map((h) => h.id);
  }
  const accountsIn = (t) => namesIn(t, cuentas);
  // "con mi tarjeta", "desde la visa": a single word that only one account has in its name
  function fuzzyAcc(t) {
    const m = norm(t).match(/(?:^|\s)(con|en|desde|de|por)\s+(?:mi|mis|la|el|tu)\s+([a-z0-9ñ]{3,})/) || norm(t).match(/(?:^|\s)(con|desde)\s+([a-z0-9ñ]{3,})/);
    if (!m) return null;
    const w = m[2], hits = cuentas.filter((c) => norm(c.nombre).split(/[^a-z0-9ñ]+/).includes(w));
    if (hits.length !== 1) return null;
    const phrase = new RegExp("(?:^|\\s)" + m[1] + "\\s+(?:mi|mis|la|el|tu)?\\s*" + w + "(?=\\s|$)", "i");
    return { id: hits[0].id, phrase };
  }
  function stripNames(text, list) {
    let d = text;
    for (const c of list) d = d.replace(new RegExp("(?<![\\p{L}\\d])" + c.nombre.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}\\d])", "giu"), " ");
    return d;
  }
  // verbs go away anywhere; small connector words only at the edges, so "pollo a la brasa" stays whole
  const VERBS = /(?<![\p{L}\d])(se\s+pag[óo]|pagu[ée]|pag[óo]|gast[ée]|gast[óo]|compr[ée]|compr[óo]|yape[ée]|plin[ée]|deposit[ée]|me\s+pagaron|me\s+pag[óo]|cobr[ée]|recib[íi]|ingres[ée]|entr[óo]|me\s+dieron|me\s+transfirieron|me\s+yapearon|me\s+plinearon|me\s+devolvieron)(?![\p{L}\d])/giu;
  const EDGEW = /^(un|una|unos|unas|el|la|los|las|de|del|desde|en|por|para|con|a|al|monto|k|mil|hoy|ayer|me|se|cuenta|y|mi|mis|pago|gasto|compra|abono|soles?|lucas?)$/i;
  const cleanDesc = (text, numRaw) => {
    const w = stripCur(stripNames(text.replace(numRaw, " "), cuentas)).replace(/[+\-]/g, " ").replace(VERBS, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    while (w.length && EDGEW.test(w[0])) w.shift();
    while (w.length && EDGEW.test(w[w.length - 1])) w.pop();
    return cap(w.join(" "));
  };
  const cleanName = (s, a) => cap(stripCur(a ? s.replace(a.raw, " ") : s).replace(/\s+(con|de|por|a)\s*$/i, "").replace(/\s+/g, " ").trim());

  // "ayer pagué 20 de taxi", "el 3 pagué 50", "el lunes almuerzo 18", "3/12 luz 120" → that day (never the future)
  // ayer, anteayer, mañana, "el 3", "el 3 de marzo", "3/12", "29/2/2024", "el lunes"...
  // never lets JavaScript roll an impossible day (31 de febrero) into the next month
  const MESES_N = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "se(?:p|)tiembre", "octubre", "noviembre", "diciembre"];
  function takeDate(t) {
    const now = new Date(), tod = (now.getHours() * 60 + now.getMinutes()) * 60000 + now.getSeconds() * 1000 + now.getMilliseconds();
    const day0 = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const T0 = day0(now).getTime();
    const at = (d) => day0(d).getTime() + tod;
    const valid = (y, mo, dd) => { const x = new Date(y, mo, dd); return x.getFullYear() === y && x.getMonth() === mo && x.getDate() === dd; };
    const DIAS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
    let m, d = null, label = "", future = false, alt = null, invalid = false;
    const plus = (n) => { const x = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n); return x; };
    if ((m = t.match(/(^|\s)pasado\s+ma[ñn]ana(?=\s|$)/i))) { d = plus(2); label = "pasado mañana"; }
    else if ((m = t.match(/(^|\s)(?<!la\s)(?<!esta\s)ma[ñn]ana(?=\s|$)/i))) { d = plus(1); label = "mañana"; }
    else if ((m = t.match(/(^|\s)(anteayer|antier|antes de ayer)(?=\s|$)/i))) { d = plus(-2); label = "anteayer"; }
    else if ((m = t.match(/(^|\s)ayer(?=\s|$)/i))) { d = plus(-1); label = "ayer"; }
    else if ((m = t.match(/(^|\s)(?:el\s+)?(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)(?:\s+pasado)?(?=\s|$)/i))) {
      const w = DIAS.indexOf(norm(m[2])); let back = (now.getDay() - w + 7) % 7; if (back === 0) back = 7; d = plus(-back); label = "el " + m[2].toLowerCase();
    } else if ((m = t.match(/(^|\s)(?:el\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=\s|$)/i)) || (m = t.match(new RegExp("(^|\\s)(?:el\\s+)?(\\d{1,2})\\s+de\\s+(" + MESES_N.join("|") + ")(?:\\s+(?:de|del)\\s+(\\d{4}))?(?=\\s|$)", "i")))) {
      const dd = +m[2];
      const mo = /^\d+$/.test(m[3]) ? +m[3] - 1 : MESES_N.findIndex((x) => new RegExp("^" + x + "$", "i").test(norm(m[3])));
      label = /^\d+$/.test(m[3]) ? `el ${m[2]}/${m[3]}${m[4] ? "/" + m[4] : ""}` : `el ${dd} de ${norm(m[3])}${m[4] ? " de " + m[4] : ""}`;
      if (mo < 0 || mo > 11) invalid = true;
      else if (m[4]) { let y = +m[4]; if (y < 100) y += 2000; if (!valid(y, mo, dd)) invalid = true; else d = new Date(y, mo, dd); }
      else {
        const y = now.getFullYear();
        if (valid(y, mo, dd)) { d = new Date(y, mo, dd); if (d.getTime() > T0 && valid(y - 1, mo, dd)) alt = new Date(y - 1, mo, dd); }
        else if (valid(y - 1, mo, dd) && new Date(y - 1, mo, dd).getTime() <= T0) { invalid = !(mo === 1 && dd === 29); if (!invalid) d = new Date(y - 1, mo, dd); }
        else invalid = true;
        if (mo === 1 && dd === 29 && !valid(y, mo, dd)) { d = null; invalid = true; }
      }
    } else if ((m = t.match(/(^|\s)el\s+(\d{1,2})(?=\s+(?!soles|lucas|d[oó]lares|%)[^\d])/i)) || (m = t.match(/(\s)el\s+(\d{1,2})$/i))) {
      const n = +m[2];
      if (n >= 1 && n <= 31) {
        // the most recent past day with that number (el 31 on March 5 → January 31, never "March 3")
        for (let k = 0; k <= 12 && !d; k++) { const y = now.getFullYear(), mo = now.getMonth() - k; const x = new Date(y, mo, 1); if (valid(x.getFullYear(), x.getMonth(), n)) { const c = new Date(x.getFullYear(), x.getMonth(), n); if (c.getTime() <= T0) d = c; } }
        label = "el " + n;
      }
    }
    if (!m || (!d && !invalid)) return null;
    const rest = (t.slice(0, m.index) + " " + t.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim();
    if (invalid) return { invalid: true, label, rest };
    if (d.getTime() > T0) future = true;
    return { ts: at(d), label, rest, future, alt: alt ? at(alt) : null };
  }
  function interpret(text) {
    const t = text.trim();
    const low = norm(t);
    if (!t) return null;
    if (/^si,? ?reiniciar$/.test(low)) return { cmd: "reset-ok" };
    if (/^si,? ?borrar$/.test(low)) return { cmd: "del-ok" };
    if (/^(reiniciar|borrar todo|empezar de nuevo)$/.test(low)) return { cmd: "reset" };
    if (/^(deshacer|undo|me equivoque)$/.test(low)) return { cmd: "undo" };
    if (/^(eliminalo|eliminala|elimina(?:r)?(?: eso| esto)?|borralo|borrala|borra(?:r)?(?: eso| esto)?|quitalo|anulalo|anular|(?:elimina|eliminar|borra|borrar|quita|quitar) (?:el )?ultimo(?: movimiento| gasto| ingreso)?|borra el ultimo|borrar ultimo)$/.test(low)) return { cmd: "delast" };
    { const dm = t.match(/^(?:yo\s+)?le\s+debo\s+(?:a\s+)?(.+)$/i) || t.match(/^debo\s+(?:a\s+)?(.+)$/i); const cm = t.match(/^(.+?)\s+me\s+debe[n]?\s*(.*)$/i);
      if (dm || cm) { const a = amountIn(t); if (a) { const raw = dm ? dm[1] : cm[1] + " " + cm[2]; const quien = cap(stripCur(raw.replace(a.raw, " ")).replace(/\b(soles|lucas|dolares|dólares|por|de|el|la)\b/gi, " ").replace(/\s+/g, " ").trim()) || "alguien"; return { cmd: "deuda", tipo: dm ? "debo" : "medeben", monto: a.v, cur: curIn(t), quien }; } } }
    { const fx = fixIntent(low, t); if (fx) return fx; }
    { const qk = queryIntent(low, t); if (qk) return qk; }
    { const dk = problemKind(low, t); if (dk) return { cmd: "diag", kind: dk }; }
    if (/^(resumen|reporte|balance|como voy)\??/.test(low)) return { cmd: "resumen" };
    if (/^(mis )?cuentas\??$/.test(low)) return { cmd: "cuentas" };
    if (/^(mis )?(limites|topes)\??$/.test(low)) return { cmd: "limites" };
    // savings goals were removed (v41): old habits get an explanation, never a movement by mistake
    if (/^(mis )?metas?\??$|^(nueva meta|crear meta|borrar meta|eliminar meta|meta)\s|^(ahorre|ahorrar|aparte|apartar|separe|junte)\b/.test(low)) return { cmd: "sin-metas" };
    if (/^(estadisticas|graficos?|como voy este mes)\??$/.test(low)) return { cmd: "pro", what: "estadisticas" };
    if (/^(mis )?(pagos fijos|fijos|pagos recurrentes|recurrentes)\??$/.test(low)) return { cmd: "pro", what: "fijos" };
    if (/^(buscar|busqueda)$/.test(low)) return { cmd: "pro", what: "buscar" };
    if (/^(saldo|cuanto tengo|cuanto me queda)\??$/.test(low)) return { cmd: "saldo" };
    if (/^(ayuda|help|\?|que puedes hacer)\??$/.test(low)) return { cmd: "ayuda" };
    if (/^(hola|holi|buenas|buenos dias|buenas tardes|buenas noches|hey|que tal|gracias|ok|listo)\b[!. ]*$/.test(low)) return { cmd: "hola", gracias: /gracias/.test(low) };
    if (/^(tc|t\.?c\.?|tipo de cambio|(el )?dolar( esta)?( a| en)?)\??$/.test(low)) return { cmd: "tc?" };
    let m = low.match(/^(?:tc|t\.c\.?|tipo de cambio|(?:el )?dolar(?: esta)?(?: a| en)?)\s*(?:s\/\.?)?\s*(\d+(?:[.,]\d+)?)$/);
    if (m) return { cmd: "tc", valor: parseFloat(m[1].replace(",", ".")) };

    // recuentos
    if (/^(mis )?(recuentos|cajas|libros)\??$/.test(low)) return { cmd: "lib-list" };
    m = t.match(/^(?:nuevo recuento|nueva caja|nuevo libro|crear recuento|crea recuento|agregar recuento|agrega recuento|otro recuento)\s+(.+)$/i);
    if (m) return { cmd: "lib-new", nombre: cap(m[1].trim()) };
    m = t.match(/^renombrar (?:recuento|caja|libro)\s+(.+?)\s+(?:a|por)\s+(.+)$/i);
    if (m) return { cmd: "lib-ren", id: libroIn(m[1]), nombre: cap(m[2].trim()) };
    m = t.match(/^(?:borrar|eliminar) (?:recuento|caja|libro)\s+(.+)$/i);
    if (m) return { cmd: "lib-del", id: libroIn(m[1]) };
    m = t.match(/^(?:cambiar a|cambia a|ir a|abrir|abre|ver|usar)\s+(?:recuento\s+|caja\s+)?(.+)$/i);
    if (m && libroIn(m[1])) return { cmd: "lib-go", id: libroIn(m[1]) };

    // exports
    if (/\b(imagen|png)\b/.test(low) && /\b(mes|reporte|estado|cuenta|historial|todo|ano|20\d\d|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\b/.test(low) && !amountIn(t.replace(/\b20\d\d\b/g, ""))) return { cmd: "export", fmt: "img", low };
    { const f = low.match(/\b(pdf|excel|xlsx|hoja de calculo)\b/); if (f && !amountIn(t.replace(/\b20\d\d\b/g, ""))) return { cmd: "export", fmt: f[1] === "pdf" ? "pdf" : "xlsx", low }; }
    // affordability
    if (/(me alcanza|alcanza para|puedo gastar|me da para|puedo comprar)/.test(low)) {
      const a = amountIn(t);
      return { cmd: "alcanza", monto: a ? a.v : null, cur: curIn(t) };
    }
    // limits
    m = t.match(/^(?:sin|quitar|borrar)\s+(?:limite|límite|tope)\s+(?:de\s+|para\s+)?(\S+)/i);
    if (m) return { cmd: "limite-off", cat: catFromWord(m[1]) };
    m = t.match(/^(?:limite|límite|tope|presupuesto)\s+(?:de\s+|para\s+|en\s+)?(\S+)\s+(.+)$/i);
    if (m) { const a = amountIn(m[2]); return { cmd: "limite", cat: catFromWord(m[1]), word: m[1], monto: a ? a.v : null }; }
    // accounts
    m = t.match(/^(?:nueva cuenta|crear cuenta|crea cuenta|agregar cuenta|agrega cuenta|abrir cuenta)\s+(.+)$/i);
    if (m) { const z = m[1].match(/\s(?:s\/\s*)?0+(?:[.,]0+)?\s*(?:soles|dolares|dólares)?\s*$/i), a = amountIn(m[1]); if (!a && z) return { cmd: "nueva", nombre: cleanName(m[1].replace(z[0], " "), null), moneda: curIn(m[1]) || "PEN", monto: 0 }; const nm = cleanName(m[1], a) || (curIn(m[1]) === "USD" ? "Dólares" : curIn(m[1]) === "PEN" && /soles?/i.test(m[1]) ? "Soles" : ""); return { cmd: "nueva", nombre: nm, moneda: curIn(m[1]) || "PEN", monto: a ? a.v : null }; }
    if (/^(?:eliminar|borrar|editar|gestionar|administrar|quitar|cerrar|ver)\s+(?:mis\s+|las\s+)?cuentas(?:\s+que\s+(?:ya\s+)?no\s+uso)?$/.test(low) || /^(?:eliminar|borrar|cerrar|quitar)\s+(?:una\s+)?cuenta$/.test(low)) return { cmd: "pro", what: "gcuentas" };
    m = t.match(/^(?:borrar|eliminar|cerrar|quitar) (?:la )?cuenta\s+(.+)$/i);
    if (m) return { cmd: "del", ids: accountsIn(m[1]) };
    m = t.match(/^(?:renombrar|cambiar nombre)\s+(.+?)\s+(?:a|por)\s+(.+)$/i);
    if (m) return { cmd: "ren", ids: accountsIn(m[1]), nombre: cap(m[2].trim()) };

    { const dt = takeDate(t); if (dt && dt.rest) { const r2 = interpret(dt.rest); if (r2 && (r2.cmd === "mov" || r2.cmd === "tr")) {
        if (dt.invalid) return { cmd: "fecha-mala", label: dt.label };
        r2.when = dt.ts; r2.whenLabel = dt.label; if (dt.future) { r2.future = true; r2.alt = dt.alt; } return r2; } } }
    const a = amountIn(t);
    if (!a) return { cmd: "nada" };
    const ids = accountsIn(t);
    const cur = curIn(t);
    { const who = (s0) => cap(stripCur(stripNames(s0.replace(a.raw, " "), cuentas)).replace(/\b(soles|lucas|dolares|dólares|con|de|el|la|los|por)\b/gi, " ").replace(/\s+/g, " ").trim());
      let pm = t.match(/^(?:yo\s+)?(?:le\s+)?(?:pagu[eé]|devolv[ií]|di)\s+a\s+(.+)$/i);
      if (pm && who(pm[1])) return { cmd: "mov", tipo: "out", monto: a.v, cur, desc: "Pago a " + who(pm[1]), cat: null, ids };
      pm = t.match(/^(.+?)\s+me\s+(?:pag[oó]|devolvi[oó]|yape[oó]|plin[eó])(?=\s|$)(.*)$/i);
      if (pm && who(pm[1]) && !/^(ya|hoy|ayer)$/i.test(who(pm[1]))) return { cmd: "mov", tipo: "in", monto: a.v, cur, desc: (/yape/i.test(t) ? "Yape de " : /plin/i.test(t) ? "Plin de " : "Pago de ") + who(pm[1]).replace(/^(mi|mis)\s+/i, ""), cat: "Ingreso", ids }; }
    if (/^(transfer\w*|transfier\w*|pas[ée]|pasar|pasa|mov[ií]|mover|mueve|traspas\w*)\b/i.test(low) && ids.length < 2 && cuentas.length >= 2 && /\s(a|al|hacia|de|desde)\s/i.test(" " + t + " ")) { const toIt = !!ids[0] && new RegExp("(?:^|\\s)(?:a|al|hacia)\\s+(?:la\\s+cuenta\\s+)?" + norm(accName(ids[0])).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(low); return { cmd: "tr-ask", monto: a.v, cur, desde: toIt ? null : ids[0] || null, hacia: toIt ? ids[0] : null }; }
    if (TR_WORDS.test(low) && ids.length >= 2) return { cmd: "tr", monto: a.v, cur, desde: ids[0], hacia: ids[1] };
    if (TR_WORDS.test(low) && ids.length === 1 && words(t).split(words(accName(ids[0]))).length > 2) return { cmd: "tr", monto: a.v, cur, desde: ids[0], hacia: ids[0] };
    if (INI_WORDS.test(low) && !IN_WORDS.test(low)) return { cmd: "inicial", monto: a.v, ids };
    const charged = /\bme\s+(cobraron|cobran|cobro|cobró|descontaron|descuentan|quitaron|debitaron|cargaron)\b/i.test(t);
    const tipo = !charged && (IN_WORDS.test(low) || /^\+/.test(t)) ? "in" : "out";
    const REP = /\s*(?:cada mes|todos los meses|mensual(?:mente)?|al mes)\b/i;
    const repeat = REP.test(low);
    let dsrc = t.replace(REP, " ");
    if (!ids.length) { const fz = fuzzyAcc(t); if (fz) { ids.push(fz.id); dsrc = norm(t) === t ? t.replace(fz.phrase, " ") : t.replace(new RegExp(fz.phrase.source.replace(/ñ/g, "[ñn]"), "i"), " "); if (dsrc === t) dsrc = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(fz.phrase, " "); } }
    let desc = cleanDesc(dsrc.replace(/\bme\s+(cobraron|cobran|cobr[oó]|descontaron|descuentan|quitaron|debitaron|cargaron)\b/i, " "), a.raw) || cleanDesc(t, a.raw);
    // v55: everyday phrasing → a clean description
    const MEAL = { almorce: "Almuerzo", almorzamos: "Almuerzo", cene: "Cena", cenamos: "Cena", desayune: "Desayuno", desayunamos: "Desayuno", lonchee: "Lonche", tome: "Bebida" };
    { const w0 = norm(desc).split(" ")[0]; if (MEAL[w0]) desc = cap([MEAL[w0], ...desc.split(" ").slice(1)].join(" ").trim()); }
    desc = desc.replace(/^(Le|Les)\s+/i, "").replace(/^(Mand[eé]|Envi[eé]|Transfer[ií])\s+/i, "").replace(/^(a|al)\s+/i, "");
    if (/\b(yape[eé]|yapie|le\s+yape)/i.test(t) && tipo === "out") desc = desc ? "Yape a " + desc.replace(/^(a|al)\s+/i, "") : "Yape";
    else if (/\b(plin[eé]|le\s+pline)/i.test(t) && tipo === "out") desc = desc ? "Plin a " + desc.replace(/^(a|al)\s+/i, "") : "Plin";
    else if (/me\s+yapearon/i.test(t) && (!desc || /^ingreso$/i.test(desc))) desc = "Yape recibido";
    else if (/me\s+plinearon/i.test(t) && (!desc || /^ingreso$/i.test(desc))) desc = "Plin recibido";
    else if (/me\s+depositaron/i.test(t) && (!desc || /^depositaron$/i.test(desc))) desc = "Depósito";
    desc = cap(desc.replace(/^(Depositaron|Cobraron)\s*(de\s+)?/i, "").trim()) || desc;
    return { cmd: "mov", tipo, monto: a.v, cur, desc, ids, repeat };
  }

  // ---------- several lines at once (a list, or messages copied/exported from WhatsApp) ----------
  // "[19/12/26, 14:30] José: pagué 20 taxi" · "19/12/2026 2:30 p. m. - José: taxi 20" · "[2:30 p. m., 19/12/2026] José: …"
  function waLine(l) {
    let s = l.replace(/[\u200e\u200f\u202a-\u202e]/g, "").trim(), ts = null;
    const D = "(\\d{1,2})[/.-](\\d{1,2})(?:[/.-](\\d{2,4}))?", H = "(\\d{1,2}):(\\d{2})(?::\\d{2})?\\s*([ap]\\.?\\s*m\\.?)?";
    const mk = (d, mo, y, h, mi, ap) => { let Y = y ? +y : new Date().getFullYear(); if (Y < 100) Y += 2000; let hh = +h; if (ap && /p/i.test(ap) && hh < 12) hh += 12; if (ap && /a/i.test(ap) && hh === 12) hh = 0; const t = new Date(Y, +mo - 1, +d, hh, +mi).getTime(); return t > 0 && +mo >= 1 && +mo <= 12 && +d >= 1 && +d <= 31 ? t : null; };
    let m = s.match(new RegExp("^\\[?" + D + ",?\\s+" + H + "\\]?\\s*(?:-\\s*)?"));
    if (m) { ts = mk(m[1], m[2], m[3], m[4], m[5], m[6]); s = s.slice(m[0].length); }
    else if ((m = s.match(new RegExp("^\\[" + H + ",\\s*" + D + "\\]\\s*")))) { ts = mk(m[4], m[5], m[6], m[1], m[2], m[3]); s = s.slice(m[0].length); }
    if (ts != null) { const who = s.match(/^([^:]{1,40}):\s+/); if (who) s = s.slice(who[0].length); }
    return { text: s.replace(/^[-•*·\d]+[.)]\s+(?=\D)/, "").replace(/^[-•*·]\s*/, "").trim(), ts };
  }
  function bulkParse(tx) {
    return String(tx || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(-1500).map((raw) => {
      const w = waLine(raw);
      if (!w.text || /^<(multimedia|media) omitid/i.test(w.text) || /(imagen|sticker|audio|video) omitid/i.test(w.text)) return { raw, text: w.text, r: null };
      let r = null; try { r = interpret(w.text); } catch (e) {}
      if (r && (r.cmd === "mov" || r.cmd === "tr") && !r.future && r.monto > 0) { if (w.ts && !r.when) r.when = w.ts; return { raw, text: w.text, r }; }
      return { raw, text: w.text, r: null };
    });
  }
  // same amount on the same day already in CAJA → probably registered before (left unchecked)
  const dayK = (t) => { const d = new Date(t); return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate(); };
  let dupIdx = null;
  function bulkDup(r) {
    if (!dupIdx) { dupIdx = new Map(); for (const m of allMovs()) { const k = dayK(m.ts); if (!dupIdx.has(k)) dupIdx.set(k, []); dupIdx.get(k).push(m.monto); if (m.orig) dupIdx.get(k).push(m.orig.monto); } }
    return (dupIdx.get(dayK(r.when || Date.now())) || []).some((v) => Math.abs(v - r.monto) < 0.005);
  }
  function bulkSheet(tx) {
    clearTimeout(sheetT); dupIdx = null;
    $("sheetTitle").textContent = "Varias a la vez"; $("sheet").dataset.kind = "bulk";
    const draw = (items) => {
      const ok = items.filter((x) => x.r);
      const chk = () => [...$("bkList").querySelectorAll("[data-bl]")].filter((c) => c.checked).length;
      const def = targetAccount([]) || (cuentas[0] || {}).id;
      $("bkList").innerHTML = items.length ? items.map((x, i) => {
        if (!x.r) return `<div class="bl-row no"><span class="bl-t"><b>${esc((x.text || x.raw).slice(0, 90))}</b><small>No es un gasto ni un ingreso · se salta</small></span></div>`;
        const r = x.r, tr = r.cmd === "tr", cta = tr ? r.desde : (r.ids && r.ids[0]) || def;
        const cat = tr ? "Transferencia" : r.cat || catOf(r.desc, r.tipo), cur = r.cur || accCur(cta) || "PEN";
        const when = r.when ? new Date(r.when).toLocaleDateString("es-PE", { day: "numeric", month: "short" }) : "hoy";
        const dup = x.dup != null ? x.dup : (x.dup = bulkDup(r));
        return `<label class="bl-row${dup ? " dup" : ""}"><input type="checkbox" data-bl="${i}"${dup ? "" : " checked"}><span class="bl-t"><b>${esc(tr ? `${accName(r.desde)} → ${accName(r.hacia)}` : r.desc || cat)}</b><small>${tr ? "🔁" : catEmoji(cat)} ${esc(cat)} · ${esc(when)}${!tr && r.ids && r.ids[0] ? " · " + esc(accName(r.ids[0])) : ""}${dup ? ` · <em>parece que ya está registrado</em>` : ""}</small></span><b class="bl-a ${tr ? "" : r.tipo}">${tr ? "" : r.tipo === "in" ? "+" : "−"}${esc(fmt(r.monto, cur))}</b></label>`;
      }).join("") : `<p class="sheet-note">Pega aquí tu lista.</p>`;
      const n = chk();
      $("bkGo2").textContent = n ? `Registrar ${n}` : "Registrar";
      $("bkGo2").disabled = !n;
      $("bkList").onchange = () => { const k = chk(); $("bkGo2").textContent = k ? `Registrar ${k}` : "Registrar"; $("bkGo2").disabled = !k; };
      const tot = ok.filter((x) => x.r.cmd === "mov").reduce((a, x) => a + (x.r.tipo === "in" ? 1 : -1) * (inSoles(x.r.monto, x.r.cur || "PEN") || 0), 0);
      $("bkSum").textContent = ok.length ? `${ok.length} de ${items.length} línea${items.length === 1 ? "" : "s"} se entienden · total ${fmt(tot)}` : "";
    };
    $("sheetBody").innerHTML = `<div class="ed-form bl">
      <p class="sheet-note">Una línea por gasto o ingreso. También sirve copiar mensajes de WhatsApp (uso la fecha de cada mensaje) o pegar un chat exportado.</p>
      <textarea class="ed-in bl-in" id="bkTx" rows="4" placeholder="taxi 12&#10;menú 15&#10;me pagaron 1500 con BCP&#10;[19/12/26, 14:30] Tú: pasaje 3.50"></textarea>
      ${cuentas.length > 1 ? `<label>Cuenta para las líneas que no dicen cuál<select class="ed-in" id="bkCta">${cuentas.map((c) => `<option value="${esc(c.id)}"${c.id === (targetAccount([]) || "") ? " selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></label>` : ""}
      <div class="bl-list" id="bkList"></div>
      <p class="sheet-note" id="bkSum"></p>
      <div class="opts row"><button class="opt" type="button" id="bkNo">Cancelar</button><button class="opt primary" type="button" id="bkGo2">Registrar</button></div></div>`;
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
    let items = [];
    const reparse = () => { items = bulkParse($("bkTx").value); draw(items); };
    $("bkTx").value = tx || ""; reparse();
    let tm = null; $("bkTx").addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(reparse, 250); });
    if ($("bkCta")) $("bkCta").onchange = () => { if (sel !== $("bkCta").value && acc($("bkCta").value)) { sel = $("bkCta").value; try { localStorage.setItem("caja-sel", sel); } catch (e) {} } draw(items); };
    $("bkNo").onclick = () => closeSheet();
    if (!tx) setTimeout(() => { try { $("bkTx").focus(); } catch (e) {} }, 300);
    $("bkGo2").onclick = async () => {
      const b = $("bkGo2"); if (b.disabled) return; b.disabled = true; b.textContent = "Guardando…";
      await ensureDefault();
      const pick = new Set([...$("bkList").querySelectorAll("[data-bl]")].filter((c) => c.checked).map((c) => +c.dataset.bl));
      const def = ($("bkCta") && acc($("bkCta").value) ? $("bkCta").value : null) || targetAccount([]) || cuentas[0].id;
      const ids = [], skipped = []; let base = Date.now();
      for (const i of [...pick].sort((a, b) => a - b)) {
        const x = items[i]; if (!x || !x.r) continue; const r = x.r;
        const ts = r.when ? Math.min(r.when, Date.now()) : base++;
        try {
          if (r.cmd === "tr") {
            if (!acc(r.desde) || !acc(r.hacia) || r.desde === r.hacia) { skipped.push(x.text); continue; }
            const cd = accCur(r.desde), ch = accCur(r.hacia); let monto = r.monto, montoDest = null, orig = null;
            if (r.cur && r.cur !== cd) { const v = convert(r.monto, r.cur, cd); if (v == null) { skipped.push(x.text); continue; } monto = Math.round(v * 100) / 100; }
            if (cd !== ch) { const v = convert(monto, cd, ch); if (v == null) { skipped.push(x.text); continue; } montoDest = Math.round(v * 100) / 100; orig = { monto, moneda: cd, tc: rate() }; }
            ids.push(await store.add({ ts, tipo: "tr", monto, montoDest, orig, desc: "", cat: "Transferencia", texto: x.text, desde: r.desde, hacia: r.hacia }));
          } else {
            const id = (r.ids && r.ids[0] && acc(r.ids[0])) ? r.ids[0] : def, ac = accCur(id);
            let monto = r.monto, orig = null;
            if (r.cur && r.cur !== ac) { const v = convert(r.monto, r.cur, ac); if (v == null) { skipped.push(x.text); continue; } orig = { monto: r.monto, moneda: r.cur, tc: rate() }; monto = Math.round(v * 100) / 100; }
            ids.push(await store.add({ ts, tipo: r.tipo, monto, orig, desc: r.desc, cat: r.cat || catOf(r.desc, r.tipo), texto: x.text, cuenta: id }));
          }
        } catch (e) { skipped.push(x.text); }
      }
      closeSheet(); buzz(15);
      const done = ids.filter(Boolean);
      if (done.length) { coin("pop"); toast(`Registré ${done.length} movimiento${done.length === 1 ? "" : "s"}`, async () => { for (const id of done) await store.remove(id); }); }
      say(done.length ? `Registré <b>${done.length}</b> movimiento${done.length === 1 ? "" : "s"} de tu lista.${skipped.length ? ` No pude con ${skipped.length}: ${esc(skipped.slice(0, 3).join(" · "))}${skipped.length > 3 ? "…" : ""} (falta el tipo de cambio o la cuenta).` : ""}` : "No registré nada.");
    };
  }

  // ---------- numbers ----------
  // running-balance ledger: built once, reused until the data changes (fast even with thousands of movements)
  let ledger = null;
  function ledgerKey() {
    let h = movs.length * 7 + cuentas.length;
    for (const m of movs) h = (h * 31 + (m.ts % 1e7) + Math.round(m.monto * 100) + (m.tipo === "out" ? 1 : m.tipo === "in" ? 2 : 3)) | 0;
    for (const c of cuentas) h = (h * 17 + Math.round((c.inicial || 0) * 100) + c.id.length) | 0;
    return activo + "|" + h + "|" + cuentas.map((c) => c.id).join(",");
  }
  function getLedger() {
    const key = ledgerKey();
    if (ledger && ledger.key === key) return ledger;
    const start = {}; for (const c of cuentas) start[c.id] = c.inicial || 0;
    const sorted = [...movs].sort((x, y) => x.ts - y.ts), ts = new Float64Array(sorted.length), snaps = new Array(sorted.length);
    let b = { ...start };
    sorted.forEach((m, i) => {
      b = { ...b };
      if (m.tipo === "tr") { if (m.desde in b) b[m.desde] -= m.monto; if (m.hacia in b) b[m.hacia] += m.montoDest != null ? m.montoDest : m.monto; }
      else if (m.cuenta in b) b[m.cuenta] += m.tipo === "in" ? m.monto : -m.monto;
      ts[i] = m.ts; snaps[i] = b;
    });
    return (ledger = { key, start, ts, snaps });
  }
  function balances(upTo) {
    const L = getLedger(), n = L.ts.length;
    if (!n) return { ...L.start };
    if (upTo == null || upTo >= L.ts[n - 1]) return { ...L.snaps[n - 1] };
    let lo = 0, hi = n - 1, k = -1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (L.ts[mid] <= upTo) { k = mid; lo = mid + 1; } else hi = mid - 1; }
    return { ...(k < 0 ? L.start : L.snaps[k]) };
  }
  function totals(scope) {
    const all = scope === "all";
    const ids = all ? cuentas.map((c) => c.id) : [scope];
    const cur = all ? "PEN" : accCur(scope);
    const conv = (v, c) => (all ? toPEN(v, c) : v);
    const b = balances();
    let ini = 0, out = 0, inn = 0, saldo = 0, hoy = 0;
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    for (const id of ids) { ini += conv((acc(id) || {}).inicial || 0, accCur(id)); saldo += conv(b[id] || 0, accCur(id)); }
    for (const m of movs) {
      if (m.tipo === "tr" || !ids.includes(m.cuenta)) continue;
      const v = conv(m.monto, accCur(m.cuenta));
      if (m.tipo === "out") { out += v; if (m.ts >= t0.getTime()) hoy += v; } else inn += v;
    }
    return { cur, ini, out, inn, saldo, hoy };
  }
  const libre = () => (cuentas.length && sel !== "all" ? totals(sel).saldo : 0);
  const diario = (l = libre()) => l / daysLeft();
  // each account keeps its own budget usage (never mixes accounts or currencies)
  function spentInCat(cat, upTo = Infinity, accId = sel) {
    const from = monthStart(upTo === Infinity ? Date.now() : upTo);
    let s = 0;
    for (const m of movs) if (m.tipo === "out" && m.cat === cat && m.cuenta === accId && m.ts >= from && m.ts <= upTo) s += m.monto;
    return s;
  }
  const touches = (m, id) => m.cuenta === id || m.desde === id || m.hacia === id;
  const hasUSD = () => cuentas.some((c) => c.moneda === "USD");
  const barHtml = (pct, cls = "") => `<div class="bar-l ${cls}"><i style="width:${Math.max(2, Math.min(100, pct)).toFixed(1)}%"></i></div>`;

  // ---------- replies (receipts) ----------
  const hhmm = (d) => new Date(d).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });
  function limitLine(cat, upTo, accId = sel) {
    const lim = limites[cat];
    if (!lim) return "";
    const s = spentInCat(cat, upTo, accId);
    const pct = (s / lim) * 100;
    const cls = pct > 100 ? "over" : pct >= 80 ? "warn" : "";
    const msg = pct > 100 ? `Superaste el tope de ${cat}` : pct >= 80 ? `Ojo: ya vas ${Math.round(pct)}% del tope de ${cat}` : `${cat} este mes`;
    return `<div class="tk-hr"></div><div class="tk-foot"><span>${esc(msg)}</span><b>${esc(num(s))}/${esc(num(lim))}</b></div>${barHtml(pct, cls)}`;
  }
  function cuentasHtml() {
    if (!cuentas.length) return `Aún no tienes cuentas. Escribe <b>nueva cuenta BCP 3000</b>.`;
    const b = balances();
    const rows = cuentas.map((c) => `<div class="tk-foot"><span>${accTag(c.id)}</span><b class="${b[c.id] < 0 ? "out" : ""}">${esc(fmt(b[c.id], c.moneda))}</b></div>`).join("");
    return `<div class="tk"><span class="tk-title">Tus cuentas</span>${rows}` +
      (hasUSD() ? `<div class="tk-sub">${rate() ? "dólares a TC " + esc(rate().toFixed(3)) : "falta el tipo de cambio: escribe tc 3.45"}</div>` : "") + `</div>`;
  }
  function librosHtml() {
    let total = 0;
    const rows = libros.map((l) => {
      const [c, n] = l.id === activo ? [cuentas.length, movs.length] : withLibro(l.id, () => [cuentas.length, movs.length]);
      return `<div class="tk-foot"><span>${l.id === activo ? "● " : ""}${esc(l.nombre)}</span><b>${c} cuenta${c === 1 ? "" : "s"} · ${n} mov.</b></div>`;
    }).join("");
    return `<div class="tk"><span class="tk-title">Tus recuentos</span>${rows}<div class="tk-hr"></div><div class="tk-sub">Cambia con los botones de arriba o escribe <b>cambiar a</b> y el nombre.</div></div>`;
  }

  function limitesHtml() {
    const ks = Object.keys(limites);
    if (!ks.length) return `No tienes topes. Prueba <b>tope salidas 300</b> o <b>tope comida 600</b> al mes.`;
    return `<div class="tk"><span class="tk-title">Topes del mes · ${esc(accName(sel))}</span>${ks.map((k) => {
      const s = spentInCat(k), p = (s / limites[k]) * 100;
      return `<div class="cat-line"><span>${catEmoji(k)} ${esc(k)}</span><span class="amt">${esc(num(s))}/${esc(num(limites[k]))}</span>${barHtml(p, p > 100 ? "over" : p >= 80 ? "warn" : "")}</div>`;
    }).join("")}</div>`;
  }
  function resumenHtml() {
    const scope = sel;
    const T = totals(scope);
    const list = movs.filter((m) => scope === "all" || touches(m, scope));
    const cats = {};
    for (const m of list) if (m.tipo === "out" && (scope === "all" || m.cuenta === scope)) cats[m.cat] = (cats[m.cat] || 0) + (scope === "all" ? toPEN(m.monto, accCur(m.cuenta)) : m.monto);
    const entries = Object.entries(cats).sort((a, b) => b[1] - a[1]);
    const max = entries.length ? entries[0][1] : 1;
    const bars = entries.slice(0, 6).map(([k, v]) => `<div class="cat-line"><span>${catEmoji(k)} ${esc(k)}</span><span class="amt">${esc(fmt(v, T.cur))}</span>${barHtml((v / max) * 100)}</div>`).join("");
    const pct = T.ini + T.inn > 0 ? Math.round((T.out / (T.ini + T.inn)) * 100) : 0;
    const top = entries[0] ? `Tu mayor gasto: ${entries[0][0].toLowerCase()} ${catEmoji(entries[0][0])}` : "";
    return `<div class="tk"><span class="tk-title">Resumen · ${esc(scope === "all" ? "todo" : accName(scope))}</span>` +
      `<div class="tk-foot"><span>Inicial</span><b>${esc(fmt(T.ini, T.cur))}</b></div>` +
      `<div class="tk-foot"><span>Ingresos</span><b class="in">+${esc(fmt(T.inn, T.cur))}</b></div>` +
      `<div class="tk-foot"><span>Gastaste (${pct}%)</span><b class="out">−${esc(fmt(T.out, T.cur))}</b></div>` +
      `<div class="tk-hr"></div><div class="tk-row"><span>Tienes</span><span class="amt">${esc(fmt(T.saldo, T.cur))}</span></div>` +
      (scope !== "all" ? `<div class="tk-sub">Te alcanza para ${esc(fmt(Math.max(0, T.saldo / daysLeft()), T.cur))} diarios hasta fin de mes</div>` : "") +
      (bars ? `<div class="tk-hr"></div><span class="tk-sub">En qué se va</span>${bars}` : "") +
      (top ? `<div class="tk-quip">${esc(top)}</div>` : "") + `</div>`;
  }
  function alcanzaHtml(monto) {
    const AC = accCur(sel), l = totals(sel).saldo, d0 = diario(l), rest = l - monto, d1 = diario(rest);
    let verdict, emoji;
    if (rest < 0) { verdict = "No te alcanza. Te faltarían " + fmt(-rest, AC) + "."; emoji = ""; }
    else if (d1 < d0 * 0.6) { verdict = "Te alcanza, pero quedas justo el resto del mes."; emoji = ""; }
    else { verdict = "Sí te alcanza."; emoji = ""; }
    return `<div class="tk"><span class="tk-title">¿Me alcanza para ${esc(fmt(monto, AC))}?</span><div>${esc(verdict)}</div><div class="tk-hr"></div>` +
      `<div class="tk-foot"><span>Libre ahora</span><b>${esc(fmt(l, AC))}</b></div><div class="tk-foot"><span>Después</span><b class="${rest < 0 ? "out" : ""}">${esc(fmt(rest, AC))}</b></div>` +
      `<div class="tk-foot"><span>Por día ahora</span><b>${esc(fmt(d0, AC))}</b></div><div class="tk-foot"><span>Por día después</span><b>${esc(fmt(Math.max(0, d1), AC))}</b></div><div class="tk-sub">Quedan ${daysLeft()} días del mes</div></div>`;
  }
  const pickHtml = (q) => `${q}<div class="pick">${cuentas.map((c) => `<button class="chip" type="button" data-pick="${esc(c.id)}">${esc(c.nombre)} · ${esc(SYM[c.moneda])}</button>`).join("")}</div>`;
  const AYUDA = `Escríbeme como hablas:
• <b>pagué 18 de menú</b> · <b>uber 12 con BCP</b>
• <b>me yapearon 50</b> · <b>me pagaron la quincena 1800</b>
• <b>spotify 5.99 dólares</b> → lo convierto a la moneda de la cuenta
• <b>pasé 200 de BCP a efectivo</b>
• <b>¿cuánto gasté en comida esta semana?</b> · <b>saldo de BCP</b> · <b>mi último gasto</b>
• <b>no, eran 25</b> · <b>el taxi era 12</b> · <b>cambia el último a 30</b> → lo corrijo
• <b>gasto demasiado</b> · <b>mi saldo no cuadra</b> · <b>¿cómo ahorro?</b> → reviso tus números y te digo qué pasa
• <b>tope salidas 300</b> → te aviso si te pasas
• <b>¿me alcanza para 250?</b>
• <b>nuevo recuento Viaje a Cusco</b> · <b>recuentos</b> · <b>cambiar a Viaje</b>
• <b>exportar pdf</b> (de la cuenta que estás viendo) · <b>excel de noviembre</b> · <b>pdf todo</b>
• <b>pdf de BCP</b> · <b>pdf de cada cuenta</b> → un archivo por cuenta, nunca mezcladas
• <b>resumen</b> · <b>cuentas</b> · <b>deshacer</b>
• <b>nueva cuenta Ahorros dólares 500</b> · <b>tc 3.46</b>
• <b>renombrar BCP a Sueldo</b> · <b>borrar cuenta BCP</b>
• <b>ayer pagué 20 de taxi</b> · <b>el 3 luz 120</b> → con fecha pasada
• Toca un comprobante → <b>Editar</b> para cambiar monto, cuenta, categoría o fecha
• <b>estadísticas</b> · <b>pagos fijos</b> · <b>buscar</b> (también en Menú)

También puedes tocar: a mí para un consejo, el saldo para verlo en dólares, la gráfica para ver cada día, y cualquier comprobante para repetirlo o borrarlo. Desliza el resumen para cambiar de cuenta.`;

  function say(html) { ephemeral.push({ ts: Date.now() + 0.5, who: "bot", html, pending: true }); if (vista !== "chat") { $("tbDot").hidden = false; porVer = sel; } render(); settle(); }
  function askPick(q) { if (vista !== "chat") setVista("chat", true); ephemeral.push({ ts: Date.now() + 0.5, who: "bot", html: pickHtml(q), tmp: true, pending: true }); render(); settle(); }
  function echo(text, tmp) { ephemeral.push({ ts: Date.now(), who: "me", html: esc(text), tmp }); }
  // ---------- CAJA's personality: mood, greeting, celebrations ----------
  let moodUntil = 0, moodTemp = null, userName = "";
  function baseMood() {
    const h = new Date().getHours();
    if (cuentas.length && sel !== "all" && totals(sel).saldo < 0) return "worry";
    if (Object.keys(limites).some((k) => spentInCat(k) > limites[k])) return "worry";
    if (h < 6) return "sleep";
    return "smile";
  }
  function paintMood() {}
  function setMood() {}
  function greeting() {}
  function confetti() {}
  function coin() {}
  function targetAccount(ids) {
    if (ids && ids.length) return ids[0];
    if (sel !== "all" && acc(sel)) return sel;
    if (cuentas.length === 1) return cuentas[0].id;
    return null;
  }
  async function ensureDefault() { if (!cuentas.length) await store.save({ cuentas: [{ id: newId(), nombre: "Efectivo", inicial: null, moneda: "PEN" }] }); }
  const needTc = () => say(`Para convertir necesito el tipo de cambio. Escribe <b>tc 3.45</b>.`);
  const inSoles = (v, cur) => (cur === "USD" ? convert(v, "USD", "PEN") : v);

  // a date that has not arrived yet: show what would be saved and let the person choose
  let pendingFuture = null, pendingRepeat = null;
  const longDate = (ts) => new Date(ts).toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  function futurePreview(text, r) {
    echo(text);
    pendingFuture = { text, r };
    const amt = esc(fmt(r.monto, r.cur || (r.ids && r.ids[0] ? accCur(r.ids[0]) : sel !== "all" && acc(sel) ? accCur(sel) : "PEN")));
    say(`<div class="tk"><span class="tk-title">Revisa la fecha</span><div class="tk-foot"><span>${r.cmd === "tr" ? "Transferencia" : r.tipo === "in" ? "Ingreso" : "Gasto"}${r.desc ? " · " + esc(r.desc) : ""}</span><b>${amt}</b></div>` +
      `<div class="tk-sub">“${esc(r.whenLabel)}” es el <b>${esc(longDate(r.when))}</b>, y esa fecha todavía no llega. CAJA solo registra lo que ya pasó.</div>` +
      `<div class="opts row"><button class="opt primary" type="button" data-fut="hoy">Registrar con fecha de hoy</button>${r.alt ? `<button class="opt" type="button" data-fut="alt">Era el ${esc(new Date(r.alt).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" }))}</button>` : ""}<button class="opt" type="button" data-fut="no">Cancelar</button></div></div>`);
    return true;
  }

  // ---------- v55: questions about your money ("cuánto gasté en comida esta semana", "saldo de BCP", "mi último gasto") ----------
  function periodIn(low) {
    const d = new Date(), D0 = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    if (/\bhoy\b/.test(low)) return { from: D0, to: Infinity, label: "hoy" };
    if (/\bantier\b|\banteayer\b/.test(low)) return { from: D0 - 2 * 864e5, to: D0 - 864e5, label: "anteayer" };
    if (/\bayer\b/.test(low)) return { from: D0 - 864e5, to: D0, label: "ayer" };
    if (/semana pasada/.test(low)) { const w = D0 - ((d.getDay() + 6) % 7) * 864e5; return { from: w - 7 * 864e5, to: w, label: "la semana pasada" }; }
    if (/semana|ultimos 7 dias/.test(low)) { const w = D0 - ((d.getDay() + 6) % 7) * 864e5; return { from: w, to: Infinity, label: "esta semana" }; }
    if (/mes pasado/.test(low)) { const a = monthStart(new Date(d.getFullYear(), d.getMonth() - 1, 15).getTime()); return { from: a, to: monthStart(), label: "el mes pasado" }; }
    if (/\b(este ano|el ano|en el ano|este año)\b/.test(low)) return { from: new Date(d.getFullYear(), 0, 1).getTime(), to: Infinity, label: "este año" };
    return { from: monthStart(), to: Infinity, label: "este mes", def: true };
  }
  function queryIntent(low, t) {
    const isQ = /\?|^(cuanto|cuantos|cuanta|cual|cuales|en que|que|donde|muestrame|mostrame|ensename|dime|ver|mis|mi|lista|listame|dame|saldo)\b/.test(low);
    if (!isQ) return null;
    const ids = accountsIn(t);
    const STOP = /^(el|la|los|las|en|de|del|este|esta|mes|semana|hoy|ayer|pasado|pasada|total|mis|mi|todo|todas|todos|cuentas|ano|año|que|lo|llevo|he|van|va|gastado|gaste|gasto|gastos|ingresos|cuanto|cuanta|y|con|ultimos|7|dias|antier|anteayer)$/;
    const topic = () => { const m = low.match(/\b(?:en|de)\s+([a-z0-9ñ ]{3,30}?)(?:\s+(?:este|esta|hoy|ayer|el mes|la semana|en el)\b|\??$)/); if (!m) return null; const w = m[1].trim().split(" ").filter((x) => !STOP.test(x)); if (!w.length) return null; const word = w.join(" "); if (accountsIn(word).length) return null; return word; };
    if (/(cuanto tengo en total|saldo total|todas mis cuentas|cuanto tengo en todas|mis saldos|cuanta plata tengo en total)/.test(low)) return { cmd: "cuentas" };
    if (/^(saldo|cuanto (tengo|me queda|hay|queda)|cuanta plata (tengo|hay|me queda))\b/.test(low) && ids.length) return { cmd: "q", q: "saldo", id: ids[0] };
    if (/(ultimo|ultima) (gasto|ingreso|movimiento|compra|registro)|que fue lo ultimo|lo ultimo que (registre|gaste)/.test(low)) return { cmd: "q", q: "ultimo", tipo: /ingreso/.test(low) ? "in" : /gasto|compra|gaste/.test(low) ? "out" : null, id: ids[0] };
    if (/en que (gaste|gasto|se me (fue|va)|he gastado|se va)|en que categoria|mis categorias|donde (gaste|se fue|se va)|que es lo que mas gasto|en que gasto mas/.test(low)) return { cmd: "q", q: "cats", per: periodIn(low), id: ids[0] };
    if (/(cuanto|cuanta plata|cuanto dinero) (me )?(entro|ingreso|ingrese|gane|recibi|me pagaron|cobre|ha entrado|me ha entrado|he ganado|he recibido)|mis ingresos|muestrame (mis )?ingresos|lista de ingresos|que (me )?entro/.test(low)) return { cmd: "q", q: "in", per: periodIn(low), id: ids[0], list: /(mis|muestrame|lista|que (me )?entro)/.test(low) };
    if (/(cuanto|cuanta plata|cuanto dinero) (he |llevo |van |va |se me fue |me gaste )?(gaste|gastado|gasto|gastamos|se fue|pague|pagado)|(mis|muestrame|lista de|ver) (mis )?gastos|gastos de (hoy|ayer|la semana|este mes|esta semana|el mes)|que (gaste|compre|pague) (hoy|ayer|esta semana|este mes)/.test(low)) return { cmd: "q", q: "out", per: periodIn(low), id: ids[0], topic: topic(), list: /(mis|muestrame|lista|ver|que (gaste|compre|pague))/.test(low) && !/cuanto/.test(low) };
    return null;
  }
  function answerQuery(r) {
    if (!cuentas.length) return "Aún no tienes cuentas. Crea una con <b>nueva cuenta Yape 200</b>.";
    const id = r.id || (sel !== "all" && acc(sel) ? sel : cuentas[0].id), cur = accCur(id), A = esc(accName(id)), F = (v) => esc(fmt(v, cur));
    const line = (m) => `<div class="q-row"><span>${esc(catEmoji(m.cat))} ${esc(m.desc || m.cat || (m.tipo === "in" ? "Ingreso" : "Gasto"))}<small>${esc(new Date(m.ts).toLocaleDateString("es-PE", { weekday: "short", day: "numeric", month: "short" }))}</small></span><b class="${m.tipo}">${m.tipo === "out" ? "−" : "+"}${F(m.monto)}</b></div>`;
    if (r.q === "saldo") { const b = balances()[id] || 0; return `En <b>${A}</b> tienes <span class="q-big">${F(b)}</span>`; }
    const mine = movs.filter((m) => m.cuenta === id && m.tipo !== "tr");
    if (r.q === "ultimo") { const m = mine.filter((x) => !r.tipo || x.tipo === r.tipo).sort((a, b) => b.ts - a.ts)[0]; return m ? `Lo último en <b>${A}</b>:<div class="q-list">${line(m)}</div><div class="opts row"><button class="opt" type="button" data-editmov="${esc(m.id)}">Editar o eliminar</button></div>` : `Todavía no hay movimientos en ${A}.`; }
    const P = r.per, inP = mine.filter((m) => m.ts >= P.from && m.ts < P.to);
    if (r.q === "cats") {
      const o = {}; let tot = 0; for (const m of inP) if (m.tipo === "out") { o[m.cat || "Otros"] = (o[m.cat || "Otros"] || 0) + m.monto; tot += m.monto; }
      const c = Object.entries(o).sort((a, b) => b[1] - a[1]);
      if (!c.length) return `No hay gastos en <b>${A}</b> ${esc(P.label)}.`;
      return `En <b>${A}</b> ${esc(P.label)} gastaste <span class="q-big">${F(tot)}</span>, y más en <b>${esc(c[0][0])}</b>:<div class="dg-cats">${c.slice(0, 6).map(([k, v]) => `<div class="dg-cat"><span>${esc(catEmoji(k))} ${esc(k)}</span><b>${F(v)}</b><i style="width:${Math.max(4, Math.round(v / tot * 100))}%"></i><small>${Math.round(v / tot * 100)}%</small></div>`).join("")}</div>`;
    }
    const tipo = r.q === "in" ? "in" : "out";
    let sel2 = inP.filter((m) => m.tipo === tipo), what = tipo === "in" ? "te entró" : "gastaste";
    if (r.topic) {
      const cat = catFromWord(r.topic), w = norm(r.topic);
      const hit = sel2.filter((m) => (cat && m.cat === cat) || norm(m.desc || "").includes(w) || norm(m.texto || "").includes(w));
      what += ` en <b>${esc(cat && !norm(cat).includes(w) && !w.includes(norm(cat)) ? r.topic : cat || r.topic)}</b>`; sel2 = hit;
    }
    const tot = sel2.reduce((a, m) => a + m.monto, 0);
    const list = sel2.slice().sort((a, b) => b.ts - a.ts);
    return `${cap(esc(P.label))} ${what} en <b>${A}</b>: <span class="q-big ${tipo}">${F(tot)}</span>` + (list.length ? `<span class="tk-sub">${list.length} ${list.length === 1 ? "movimiento" : "movimientos"}</span>` : "") +
      (list.length && (r.list || list.length <= 6) ? `<div class="q-list">${list.slice(0, 8).map(line).join("")}</div>${list.length > 8 ? `<span class="tk-sub">y ${list.length - 8} más</span>` : ""}` : "");
  }
  // ---------- v55: corrections in plain words ("eran 25 no 20", "cambia el último a 30", "el taxi era 12") ----------
  function fixIntent(low, t) {
    const num = "(\\d[\\d.,]*\\d|\\d)";
    let m = low.match(new RegExp("^no (?:eran|era|fue)\\s+(?:s\\/\\.?\\s*)?" + num + "[ ,]+(?:eran|era|fue|sino)\\s+(?:s\\/\\.?\\s*)?" + num));
    if (m) return { cmd: "fix", monto: parseAmount(m[2]), old: parseAmount(m[1]) };
    m = low.match(new RegExp("^(?:me equivoque|me confundi|error|perdon|no)[ ,.]+(?:eran|era|es|son|fue|fueron|en realidad (?:eran|era|fue))\\s+(?:s\\/\\.?\\s*)?" + num + "(?:\\s+(?:soles|lucas))?(?:[ ,]+no\\s+" + num + ")?"));
    if (!m) m = low.match(new RegExp("^(?:eran|era|son|fueron|fue)\\s+(?:s\\/\\.?\\s*)?" + num + "(?:\\s+(?:soles|lucas))?(?:[ ,]+no\\s+(?:s\\/\\.?\\s*)?" + num + ")?\\s*$"));
    if (!m) m = low.match(new RegExp("^no (?:eran|era|fue)\\s+" + num + "[ ,]+(?:eran|era|fue|sino)\\s+" + num)), m = m ? [m[0], m[2], m[1]] : null;
    if (m) return { cmd: "fix", monto: parseAmount(m[1]), old: m[2] ? parseAmount(m[2]) : null };
    m = low.match(new RegExp("^(?:cambia|cambiar|corrige|corregir|modifica|modificar|edita|editar|pon|ponle)\\s+(?:el\\s+|la\\s+)?(?:ultimo|ultima)(?:\\s+(?:gasto|ingreso|movimiento|compra|registro))?\\s+(?:a|por|en)\\s+(?:s\\/\\.?\\s*)?" + num));
    if (m) return { cmd: "fix", monto: parseAmount(m[1]) };
    m = low.match(new RegExp("^(?:el|la|lo del|lo de la|lo de)\\s+([a-z0-9ñ ]{2,30}?)\\s+(?:era|eran|fue|costo|salio|valia|me costo)\\s+(?:s\\/\\.?\\s*)?" + num + "(?:\\s+(?:soles|lucas))?(?:[ ,]+no\\s+" + num + ")?\\s*$"));
    if (m && !/^(ultimo|ultima)$/.test(m[1])) return { cmd: "fix", monto: parseAmount(m[2]), word: m[1].trim(), old: m[3] ? parseAmount(m[3]) : null };
    return null;
  }
  async function applyFix(r) {
    if (!(r.monto > 0)) return say("El monto tiene que ser mayor que 0.");
    const id = sel !== "all" && acc(sel) ? sel : null;
    let pool = movs.filter((m) => m.tipo !== "tr" && (!id || m.cuenta === id)).sort((a, b) => b.ts - a.ts);
    if (r.word) { const cat = catFromWord(r.word), w = norm(r.word); const byName = pool.filter((m) => norm(m.desc || "").includes(w) || norm(m.texto || "").includes(w)); pool = byName.length ? byName : pool.filter((m) => cat && m.cat === cat); }
    if (r.old != null) { const exact = pool.filter((m) => Math.abs(m.monto - r.old) < 0.005); if (exact.length) pool = exact; }
    const m = pool[0];
    if (!m) return say(r.word ? `No encontré <b>${esc(r.word)}</b> en ${id ? esc(accName(id)) : "tus cuentas"}. Toca el movimiento en el chat y elige <b>Editar</b>.` : "No encontré un movimiento para corregir.");
    if (Math.abs(m.monto - r.monto) < 0.005) return say(`<b>${esc(m.desc || m.cat)}</b> ya está en ${esc(fmt(m.monto, accCur(m.cuenta)))}.`);
    const next = { ...m, monto: Math.round(r.monto * 100) / 100 }; delete next.id; if (m.orig) next.orig = null;
    // the new version is saved first, then the old one goes
    const nid = await store.add(next); await store.remove(m.id); buzz(12);
    say(`Corregido ✏️ <b>${esc(m.desc || m.cat)}</b>: <s>${esc(fmt(m.monto, accCur(m.cuenta)))}</s> → <b>${esc(fmt(next.monto, accCur(m.cuenta)))}</b>. ${esc(accName(m.cuenta))} queda en <b>${esc(fmt(balances()[m.cuenta] || 0, accCur(m.cuenta)))}</b>.` + (nid ? `<div class="opts row"><button class="opt" type="button" data-editmov="${esc(nid)}">No era ese, revisar</button></div>` : ""));
  }

  // ---------- v54: the chat understands problems, not only amounts ----------
  // "gasto mucho", "no me alcanza", "mi saldo está mal", "registré dos veces", "quiero ahorrar", "tengo deudas"…
  function problemKind(low, t) {
    const q = /\?|^(por que|como|que|cuanto|donde|en que)\b/.test(low);
    const movLike = /\b(pague|pagué|gaste|compre|me pagaron|recibi|cobre|deposite|transferi|yapee|plinee)\b/.test(low) && !q;
    const amt = amountIn(t);
    if (amt && movLike) return null;
    if (/(duplic|dos veces|repetid|doble registro|se registro doble|lo registre 2)/.test(low)) return "duplicado";
    if (/(no cuadra|descuadr|saldo (esta |sale )?(mal|raro|incorrecto|equivocado)|no coincide|no es mi saldo|me sale (otro|mal) (saldo|monto)|por que (baj|tengo (tan )?poc|tengo menos|se redujo|disminuy|no tengo)|que paso con mi (plata|dinero|saldo)|falta plata|me falta dinero|desaparecio)/.test(low)) return "saldo";
    if (/(registre mal|puse mal|me equivoque (en|con|al)|esta mal registrad|error en (un|el|mi) (gasto|ingreso|movimiento)|corregir (un|el) (gasto|ingreso|movimiento))/.test(low)) return "error";
    if (/(deuda|endeud|debo mucho|tarjeta de credito|no puedo pagar|me cobran intereses|prestamo)/.test(low) && !amt) return "deuda";
    if (/(como (puedo |hago (para|pa) )?ahorr|que hago (para|pa) ahorr|quiero ahorrar|ayudame a ahorrar|ahorrar mas|no puedo ahorrar|no logro ahorrar|tips? (para|de) ahorr|consejos? (para|de) ahorr)/.test(low)) return "ahorro";
    if (/(gasto (mucho|demasiado|un monton)|estoy gastando (mucho|demasiado)|gaste (mucho|demasiado)|se me va (la plata|el dinero|todo)|en que (gasto|se me va|se va)|donde se va|a donde se va|no me alcanza( la plata| el dinero| el sueldo)?$|no llego a fin de mes|no llego al fin|estoy (corto|ajustado|misio|quebrado|sin plata|pelado)|me quede sin (plata|dinero)|no tengo plata|no me queda (plata|nada)|no me dura)/.test(low)) return "gasto";
    if (/(problema|preocupa|estoy mal de plata|no se que hacer|ayudame con mi plata|que estoy haciendo mal|en que (estoy )?fallando|como (estoy|ando) de plata|analiza|revisa mis (gastos|cuentas|finanzas)|diagnostico|consejo|que me recomiendas|recomiendame)/.test(low)) return "general";
    return null;
  }
  function diagnose(kind) {
    if (!cuentas.length) return "Primero crea una cuenta, por ejemplo <b>nueva cuenta Yape 200</b>, y registra tus gastos. Con eso ya puedo revisar dónde se va tu plata.";
    const id = sel !== "all" && acc(sel) ? sel : cuentas[0].id, cur = accCur(id), A = esc(accName(id)), F = (v) => esc(fmt(v, cur));
    const now = Date.now(), ms = monthStart(), d = new Date(), day = d.getDate();
    const pms = monthStart(new Date(d.getFullYear(), d.getMonth() - 1, 15).getTime()), pEnd = pms + (now - ms);
    const mine = movs.filter((m) => m.cuenta === id && m.tipo !== "tr");
    const sum = (arr) => arr.reduce((a, m) => a + m.monto, 0);
    const outM = mine.filter((m) => m.tipo === "out" && m.ts >= ms), inM = mine.filter((m) => m.tipo === "in" && m.ts >= ms);
    const outP = mine.filter((m) => m.tipo === "out" && m.ts >= pms && m.ts < pEnd);
    const gasto = sum(outM), ingreso = sum(inM), gastoP = sum(outP), saldo = balances()[id] || 0;
    const byCat = (arr) => { const o = {}; for (const m of arr) o[m.cat || "Otros"] = (o[m.cat || "Otros"] || 0) + m.monto; return o; };
    const cM = byCat(outM), cP = byCat(outP), cats = Object.entries(cM).sort((a, b) => b[1] - a[1]);
    const avg = gasto / Math.max(1, day), left = daysLeft() - 1, proj = gasto + avg * left;
    const items = [];   // [level, html] level: 2 = alerta, 1 = ojo, 0 = bien
    // duplicates: same amount and description in the same account within 24 h
    const dups = []; const srt = mine.slice().sort((a, b) => a.ts - b.ts);
    for (let i = 1; i < srt.length; i++) { const a = srt[i - 1], b = srt[i]; if (a.tipo === b.tipo && Math.abs(a.monto - b.monto) < 0.005 && norm(a.desc || "") === norm(b.desc || "") && b.ts - a.ts < 864e5 && !(a.op && b.op && a.op !== b.op)) dups.push(b); }
    const movBtn = (m) => `<button class="opt" type="button" data-editmov="${esc(m.id)}">${esc(catEmoji(m.cat))} ${esc(m.desc || (m.tipo === "in" ? "Ingreso" : "Gasto"))} · ${F(m.monto)} · ${esc(new Date(m.ts).toLocaleDateString("es-PE", { day: "numeric", month: "short" }))}</button>`;
    if (saldo < 0) items.push([2, `<b>${A}</b> está en negativo (${F(saldo)}). O falta registrar un ingreso, o el saldo inicial no es el real.`]);
    if (dups.length) items.push([2, `Encontré <b>${dups.length}</b> ${dups.length === 1 ? "movimiento que parece repetido" : "movimientos que parecen repetidos"} (mismo monto y descripción el mismo día). Tócalo para revisarlo o eliminarlo:<div class="opts">${dups.slice(-4).map(movBtn).join("")}</div>`]);
    if (gasto > 0 && ingreso > 0 && gasto > ingreso) items.push([2, `Este mes gastaste <b>${F(gasto)}</b> y entró <b>${F(ingreso)}</b>: estás gastando <b>${F(gasto - ingreso)}</b> más de lo que entra.`]);
    if (avg > 0 && saldo > 0 && avg * left > saldo) { const dd = Math.floor(saldo / avg); const fin = new Date(now + dd * 864e5); items.push([2, `A tu ritmo (${F(avg)} al día), el saldo de ${A} te dura hasta el <b>${esc(fin.toLocaleDateString("es-PE", { day: "numeric", month: "long" }))}</b>, antes de fin de mes. Para llegar, gasta como máximo <b>${F(saldo / Math.max(1, left + 1))}</b> al día.`]); }
    else if (avg > 0) items.push([0, `Gastas en promedio <b>${F(avg)}</b> al día. Si sigues así cerrarás el mes con unos <b>${F(proj)}</b> de gasto${saldo - avg * left >= 0 ? ` y te quedarían <b>${F(saldo - avg * left)}</b>` : ""}.`]);
    if (gastoP > 0 && gasto > gastoP * 1.15) items.push([1, `Vas gastando <b>${gasto >= gastoP * 3 ? "más del triple" : gasto >= gastoP * 2 ? "más del doble" : Math.round((gasto / gastoP - 1) * 100) + "% más"}</b> que el mes pasado a esta misma fecha (${F(gasto)} vs ${F(gastoP)}).`]);
    else if (gastoP > 0 && gasto < gastoP * .9) items.push([0, `Bien: vas gastando <b>${Math.round((1 - gasto / gastoP) * 100)}% menos</b> que el mes pasado a esta fecha.`]);
    const ups = cats.map(([c, v]) => [c, v, cP[c] || 0]).filter(([, v, p]) => p > 0 && v > p * 1.3 && v - p > 20).slice(0, 2);
    for (const [c, v, pv] of ups) items.push([1, `${esc(catEmoji(c))} <b>${esc(c)}</b> subió: ${F(v)} este mes contra ${F(pv)} el mes pasado a esta fecha.`]);
    for (const [c, lim] of Object.entries(limites || {})) { const v = cM[c] || 0; if (lim > 0 && v > lim) items.push([2, `${esc(catEmoji(c))} Pasaste tu tope de <b>${esc(c)}</b>: ${F(v)} de ${F(lim)}.`]); }
    if (presupuesto > 0 && budgetPct() > 1) items.push([2, `Ya pasaste tu presupuesto del mes (${esc(fmt(gastoMes(), "PEN"))} de ${esc(fmt(presupuesto, "PEN"))}).`]);
    // unusually big expenses in the last 30 days
    const outs = mine.filter((m) => m.tipo === "out").map((m) => m.monto).sort((a, b) => a - b), med = outs.length ? outs[outs.length >> 1] : 0;
    const big = mine.filter((m) => m.tipo === "out" && m.ts >= now - 30 * 864e5 && med > 0 && m.monto >= med * 4 && m.monto >= 80).sort((a, b) => b.monto - a.monto).slice(0, 3);
    const topHtml = cats.length ? `<div class="dg-cats">${cats.slice(0, 4).map(([c, v]) => `<div class="dg-cat"><span>${esc(catEmoji(c))} ${esc(c)}</span><b>${F(v)}</b><i style="width:${Math.max(4, Math.round(v / gasto * 100))}%"></i><small>${Math.round(v / gasto * 100)}%</small></div>`).join("")}</div>` : "";
    const head = (t2) => `<div class="dg"><div class="dg-h">🩺 <b>${t2}</b><small>${A} · ${esc(d.toLocaleDateString("es-PE", { month: "long" }))}</small></div>`;
    const list = (arr) => arr.length ? `<ul class="dg-l">${arr.sort((a, b) => b[0] - a[0]).map(([lv, h]) => `<li class="lv${lv}">${h}</li>`).join("")}</ul>` : "";
    const btns = (...b) => `<div class="opts row">${b.join("")}</div>`;
    const bPres = `<button class="opt primary" type="button" data-action="presupuesto">Ponerme un presupuesto</button>`, bStats = `<button class="opt" type="button" data-action="estadisticas">Ver estadísticas</button>`;
    if (kind === "duplicado") return head("Revisé si hay registros repetidos") + (dups.length ? list(items.filter(([, h]) => /repetido/.test(h))) : `<p>No encontré movimientos repetidos en ${A}. Si ves uno, tócalo en el chat y elige <b>Eliminar</b>.</p>`) + "</div>";
    if (kind === "saldo" || kind === "error") {
      const ini = (acc(id) || {}).inicial || 0, inT = sum(mine.filter((m) => m.tipo === "in")), outT = sum(mine.filter((m) => m.tipo === "out"));
      const trIn = movs.filter((m) => m.tipo === "tr" && m.hacia === id).reduce((a, m) => a + (m.montoDest != null ? m.montoDest : m.monto), 0), trOut = movs.filter((m) => m.tipo === "tr" && m.desde === id).reduce((a, m) => a + m.monto, 0);
      const last = mine.slice().sort((a, b) => b.ts - a.ts).slice(0, 5);
      return head(kind === "saldo" ? "Revisemos tu saldo" : "Busquemos el error") +
        `<div class="dg-eq"><span>Saldo inicial</span><b>${F(ini)}</b><span>+ Ingresos</span><b class="in">${F(inT)}</b><span>− Gastos</span><b class="out">${F(outT)}</b>${trIn || trOut ? `<span>± Transferencias</span><b>${F(trIn - trOut)}</b>` : ""}<span class="tot">= Saldo en CAJA</span><b class="tot">${F(saldo)}</b></div>` +
        list(items.filter(([lv, h]) => lv === 2 && /(repetido|negativo)/.test(h))) +
        `<p>Si tu banco o app dice otra cifra, revisa: 1) que el <b>saldo inicial</b> sea el real, 2) que no falte ningún ingreso, 3) que nada esté repetido. Tus últimos movimientos (tócalos para corregir):</p><div class="opts">${last.map(movBtn).join("")}</div>` +
        btns(`<button class="opt" type="button" data-action="gcuentas">Corregir saldo inicial</button>`) + "</div>";
    }
    if (kind === "ahorro") {
      const flex = cats.filter(([c]) => /Comida|Salidas|Compras|Gaming|Suscripciones|Transporte|Viajes|Otros/.test(c)).slice(0, 3);
      const save = flex.reduce((a, [, v]) => a + v * .2, 0) / Math.max(1, day) * 30;
      return head("Plan para ahorrar") + topHtml +
        `<ul class="dg-l">${ingreso > 0 ? `<li class="lv0">Regla simple: aparta el <b>10%</b> de lo que entra apenas llegue (${F(ingreso * .1)} este mes) en otra cuenta, y no la toques.</li>` : ""}` +
        (flex.length ? `<li class="lv1">Si recortas un 20% en ${flex.map(([c]) => `<b>${esc(c)}</b>`).join(", ")}, ahorrarías cerca de <b>${F(save)}</b> al mes.</li>` : "") +
        `<li class="lv0">Ponte un presupuesto del mes: CAJA te avisa cuánto te queda por día.</li></ul>` + btns(bPres, bStats) + "</div>";
    }
    if (kind === "deuda") return head("Sobre tus deudas") +
      `<ul class="dg-l"><li class="lv1">Registra cada cuota como gasto con la palabra <b>cuota</b> o <b>tarjeta</b> (ej. <b>cuota tarjeta 350</b>): quedan en la categoría <b>Deudas</b> y verás cuánto se te va en eso.</li>` +
      `<li class="lv1">Si son pagos de cada mes, guárdalos como <b>pago fijo</b> y CAJA te los recuerda.</li><li class="lv0">Paga primero la deuda con más interés (normalmente la tarjeta) y nunca solo el mínimo.</li>` +
      (cM["Deudas"] ? `<li class="lv2">Este mes ya pagaste <b>${F(cM["Deudas"])}</b> en deudas${gasto ? ` (${Math.round(cM["Deudas"] / gasto * 100)}% de lo que gastaste)` : ""}.</li>` : "") + `</ul>` +
      btns(`<button class="opt primary" type="button" data-action="nuevofijo">Agregar pago fijo</button>`) + "</div>";
    // gasto / general
    if (big.length) items.push([1, `Gastos grandes del último mes: ${big.map((m) => `<b>${esc(m.desc || m.cat)}</b> ${F(m.monto)}`).join(", ")}.`]);
    if (!gasto) items.push([0, `Este mes todavía no registras gastos en ${A}. Registra todo (hasta lo pequeño) y te digo dónde se va tu plata.`]);
    const bad = items.filter(([lv]) => lv === 2).length;
    return head(bad ? `Encontré ${bad} ${bad === 1 ? "problema" : "problemas"}` : kind === "gasto" ? "Dónde se va tu plata" : "Tu situación") +
      (gasto ? `<div class="dg-k"><span>Gastado<b class="out">${F(gasto)}</b></span><span>Entró<b class="in">${F(ingreso)}</b></span><span>Saldo<b>${F(saldo)}</b></span></div>` : "") +
      topHtml + list(items) + btns(presupuesto > 0 ? bStats : bPres, presupuesto > 0 ? "" : bStats) + "</div>";
  }
  // after registering: warn right away if it looks repeated or unusually big
  function afterMovCheck(nid, cuenta, tipo, monto, desc, ts) {
    const near = movs.find((m) => m.id !== nid && m.cuenta === cuenta && m.tipo === tipo && Math.abs(m.monto - monto) < 0.005 && norm(m.desc || "") === norm(desc || "") && Math.abs(m.ts - ts) < 15 * 60000);
    if (near) return say(`⚠️ Ojo: hace un rato ya registraste <b>${esc(desc || (tipo === "in" ? "un ingreso" : "un gasto"))}</b> por ${esc(fmt(monto, accCur(cuenta)))} en ${esc(accName(cuenta))}. ¿Se repitió?<div class="opts row"><button class="opt" type="button" data-editmov="${esc(nid)}">Revisar el nuevo</button></div><span class="tk-sub">Si fue a propósito, ignora este aviso. Si se repitió, escribe <b>elimínalo</b>.</span>`);
    if (tipo !== "out") return;
    const outs = movs.filter((m) => m.cuenta === cuenta && m.tipo === "out" && m.id !== nid).map((m) => m.monto).sort((a, b) => a - b);
    if (outs.length >= 8) { const med = outs[outs.length >> 1]; if (monto >= med * 6 && monto >= 150) say(`Este gasto es bastante más grande de lo normal para ${esc(accName(cuenta))} (sueles gastar unos ${esc(fmt(med, accCur(cuenta)))}). Si el monto está mal, escribe <b>elimínalo</b> y regístralo otra vez.`); }
  }

  // ---------- handle input ----------
  async function handle(text, forcedAcc, pre) {
    const r = pre ? { ...pre } : interpret(text);
    if (!r) return;
    if (r.cmd !== "reset-ok") pendingReset = false;
    if (r.cmd !== "del-ok") pendingDelete = null;
    if (forcedAcc) r.ids = [forcedAcc];
    const stored = r.cmd === "mov" || r.cmd === "tr";
    if (!stored && !forcedAcc && !r.silent) echo(text);
    try {
      switch (r.cmd) {
        case "tc?":
          say(rate() ? `El dólar está a <b>S/ ${esc(rate().toFixed(3))}</b>\n<span class="tk-sub">${esc(tc.fuente || "manual")} · ${esc(shortDate(tc.fecha))}</span>\nPara cambiarlo: <b>tc 3.46</b>` : `Aún no hay tipo de cambio. Escribe <b>tc 3.45</b>.`);
          break;
        case "tc":
          if (!(r.valor > 1 && r.valor < 20)) { say("Ese tipo de cambio se ve raro. Ejemplo: <b>tc 3.45</b>."); break; }
          await store.saveTc({ valor: r.valor, fecha: today(), fuente: "manual" });
          say(`Listo, dólar a <b>S/ ${esc(r.valor.toFixed(3))}</b>.`);
          break;
        case "export":
          try { await exportar(r.fmt, r.low); }
          catch (e) { ephemeral = ephemeral.filter((x) => !/Preparando/.test(x.html)); say(`No pude generar el archivo (${esc((e && e.message) || "error")}). Revisa tu conexión e inténtalo otra vez.`); }
          break;
        case "lib-list": say(librosHtml()); break;
        case "lib-new": {
          if (!r.nombre) { say("Dime el nombre, por ejemplo <b>nuevo recuento Viaje a Cusco</b>."); break; }
          if (libros.some((l) => norm(l.nombre) === norm(r.nombre))) { say(`Ya tienes un recuento llamado <b>${esc(r.nombre)}</b>.`); break; }
          const l = { id: newId("l"), nombre: r.nombre };
          await store.saveLibros([...libros, l]);
          setLibro(l.id);
          say(`Recuento <b>${esc(l.nombre)}</b> creado. Lleva sus propias cuentas, movimientos y topes, separado de los demás.\nEmpieza con <b>nueva cuenta Efectivo 500</b>.`);
          break;
        }
        case "lib-go": setLibro(r.id); say(`Ahora estás en <b>${esc(libro(r.id).nombre)}</b>.`); break;
        case "lib-ren": {
          if (!r.id || !r.nombre) { say("No encontré ese recuento. Escribe <b>recuentos</b> para ver los nombres."); break; }
          const old = libro(r.id).nombre;
          await store.saveLibros(libros.map((l) => (l.id === r.id ? { ...l, nombre: r.nombre } : l)));
          say(`El recuento <b>${esc(old)}</b> ahora se llama <b>${esc(r.nombre)}</b>.`);
          break;
        }
        case "lib-del": {
          if (!r.id) { say("No encontré ese recuento. Escribe <b>recuentos</b> para ver los nombres."); break; }
          if (libros.length === 1) { say("Es tu único recuento. Para vaciarlo escribe <b>reiniciar</b>."); break; }
          pendingDelete = { libro: r.id };
          const n = withLibro(r.id, () => movs.length);
          say(`¿Borrar el recuento <b>${esc(libro(r.id).nombre)}</b> con todas sus cuentas y ${n} movimiento${n === 1 ? "" : "s"}? No se puede deshacer.\nEscribe <b>sí, borrar</b> para confirmar.`);
          break;
        }
        case "alcanza": {
          if (!r.monto) { say(`Dime cuánto, por ejemplo <b>¿me alcanza para 250?</b>\n${cuentas.length && sel !== "all" ? (totals(sel).saldo > 0 ? `En ${esc(accName(sel))} te alcanza para <b>${esc(fmt(totals(sel).saldo / daysLeft(), accCur(sel)))}</b> diarios hasta fin de mes.` : `${esc(accName(sel))} está en rojo, así que por ahora no hay margen para gastar desde ahí.`) : ""}`); break; }
          const v = inSoles(r.monto, r.cur); if (v == null) { needTc(); break; }
          say(alcanzaHtml(v));
          break;
        }
        case "limite": {
          if (!r.cat) { say(`No reconocí la categoría “${esc(r.word)}”. Usa una de estas: ${CATS.map((c) => c.n.toLowerCase()).join(", ")}.`); break; }
          if (!r.monto) { say(`Dime el monto, por ejemplo <b>tope ${esc(r.cat.toLowerCase())} 300</b>.`); break; }
          await store.save({ limites: { ...limites, [r.cat]: r.monto } });
          say(`Tope de <b>${esc(r.cat)}</b>: ${esc(fmt(r.monto))} al mes. Te aviso cuando vayas por el 80%.\n<span class="tk-sub">En ${esc(accName(sel))} este mes llevas ${esc(fmt(spentInCat(r.cat), accCur(sel)))}. Cada cuenta lleva su propio conteo.</span>`);
          break;
        }
        case "limite-off": {
          if (!r.cat || !limites[r.cat]) { say("No tenías ese tope."); break; }
          const l = { ...limites }; delete l[r.cat];
          await store.save({ limites: l });
          say(`Listo, sin tope para <b>${esc(r.cat)}</b>.`);
          break;
        }
        case "limites": say(limitesHtml()); break;
        case "nueva": {
          if (!r.nombre) { say("Dime el nombre, por ejemplo <b>nueva cuenta Efectivo 200</b>."); break; }
          if (cuentas.some((c) => norm(c.nombre) === norm(r.nombre))) { say(`Ya tienes una cuenta llamada <b>${esc(r.nombre)}</b>.`); break; }
          const c = { id: newId(), nombre: r.nombre, inicial: r.monto, moneda: r.moneda };
          await store.save({ cuentas: [...cuentas, c] });
          setSel(c.id); coin("drop");
          say(`Cuenta <b>${esc(c.nombre)}</b> en ${c.moneda === "USD" ? "dólares" : "soles"}${r.monto != null ? ` con <b>${esc(fmt(r.monto, c.moneda))}</b>` : ""}.` +
            (r.monto == null ? `\nPonle saldo: <b>saldo inicial ${esc(c.nombre)} 1000</b>.` : "") +
            (c.moneda === "USD" && !rate() ? `\nY dime el tipo de cambio: <b>tc 3.45</b>.` : ""));
          break;
        }
        case "inicial": {
          await ensureDefault();
          const id = targetAccount(r.ids);
          if (!id) { pendingText = text; askPick("¿A qué cuenta le pongo ese saldo inicial?"); break; }
          await store.save({ cuentas: cuentas.map((c) => (c.id === id ? { ...c, inicial: r.monto } : c)) });
          say(`<b>${esc(accName(id))}</b> arranca con ${esc(fmt(r.monto, accCur(id)))}\nAhora tiene <b>${esc(fmt(balances()[id], accCur(id)))}</b>`);
          break;
        }
        case "fecha-mala":
          say(`La fecha <b>${esc(r.label)}</b> no existe en el calendario (ese mes no tiene ese día). No registré nada: revisa la fecha y escríbelo otra vez.`);
          break;
        case "mov": {
          await ensureDefault();
          if (r.future && futurePreview(text, r)) break;
          let id = targetAccount(r.ids);
          if (!(r.ids && r.ids.length) && r.cur && (!id || accCur(id) !== r.cur)) { const same = cuentas.filter((c) => c.moneda === r.cur); if (same.length === 1) id = same[0].id; }
          if (!id) { echo(text, true); pendingText = text; askPick("¿De qué cuenta? (también puedes escribir “…con BCP”)"); break; }
          // v53: in one account's chat, naming another account registers it there but you stay here
          const away = sel !== id && cuentas.length >= 2 && !!acc(sel);
          if (sel !== id && !away) { sel = id; filterCat = null; try { localStorage.setItem("caja-sel", id); } catch (e) {} }
          const ac = accCur(id);
          let monto = r.monto, orig = null;
          if (r.cur && r.cur !== ac) {
            const v = convert(r.monto, r.cur, ac);
            if (v == null) { echo(text); needTc(); break; }
            orig = { monto: r.monto, moneda: r.cur, tc: rate() };
            monto = Math.round(v * 100) / 100;
          }
          const ts0 = r.when ? Math.min(r.when, Date.now()) : Date.now(); markFresh(ts0);
          const bp0 = budgetPct();
          const nid = await store.add({ ts: ts0, tipo: r.tipo, monto, orig, desc: r.desc, cat: r.cat || catOf(r.desc, r.tipo), texto: text.trim(), cuenta: id });
          if (nid) setTimeout(() => afterMovCheck(nid, id, r.tipo, monto, r.desc, ts0), 400);
          if (nid && away) { echo(text); say(`✓ Lo registré en <b>${esc(accName(id))}</b> porque la nombraste: ${esc(r.desc || (r.tipo === "in" ? "Ingreso" : "Gasto"))} ${esc(fmt(r.tipo === "in" ? monto : -monto, ac))}.<div class="opts row"><button class="opt" type="button" data-chat="${esc(id)}">Ver chat de ${esc(accName(id))}</button></div>`); }
          if (nid) toast(`${r.tipo === "in" ? "Ingreso" : "Gasto"} registrado: ${fmt(monto, ac)}` + (r.tipo === "out" ? budgetNote(bp0) : ""), async () => { await store.remove(nid); await releaseFijo({ ...r, texto: text.trim(), ts: ts0, cuenta: id, desc: r.desc }).catch(() => {}); });
          coin(r.tipo === "in" ? "drop" : "pop");
          if (r.tipo === "in") confetti();
          if (r.repeat && r.desc && !fijos.some((f) => f.cuenta === id && norm(f.nombre) === norm(r.desc))) {
            const dia = new Date(ts0).getDate();
            pendingRepeat = { nombre: r.desc, monto, cur: ac, dia, cuenta: id, tipo: r.tipo, cat: r.cat || catOf(r.desc, r.tipo) };
            say(`Dijiste que se repite cada mes. ¿Lo guardo como <b>pago fijo</b> el día ${dia}? CAJA te lo recordará cada mes y nunca lo registra dos veces.<div class="opts row"><button class="opt primary" type="button" data-rep="si">Sí, guardar pago fijo</button><button class="opt" type="button" data-rep="no">No, solo esta vez</button></div>`);
          }
          else if (!r.repeat) suggestFijo({ ts: ts0, tipo: r.tipo, monto, desc: r.desc, cuenta: id, cat: r.cat || catOf(r.desc, r.tipo) });
          if (r.when) say(`Registrado con fecha de <b>${esc(new Date(ts0).toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long" }))}</b>. Lo verás en ese día del historial.`);
          else { const nb = balances()[id]; if (nb < 0) say(`Ojo: <b>${esc(accName(id))}</b> quedó en negativo (${esc(fmt(nb, ac))}). Si fue un error, escribe <b>elimínalo</b>.`); }
          break;
        }
        case "tr": {
          if (r.future && futurePreview(text, r)) break;
          if (r.desde === r.hacia) { echo(text); say("Las dos cuentas son la misma. Elige una cuenta de origen y otra de destino."); break; }
          const awayT = sel !== r.desde && sel !== r.hacia && cuentas.length >= 2 && !!acc(sel);
          if (sel !== r.desde && sel !== r.hacia && !awayT) { sel = r.desde; filterCat = null; try { localStorage.setItem("caja-sel", sel); } catch (e) {} }
          const cd = accCur(r.desde), ch = accCur(r.hacia);
          let monto = r.monto;
          if (r.cur && r.cur !== cd) { const v = convert(r.monto, r.cur, cd); if (v == null) { echo(text); needTc(); break; } monto = Math.round(v * 100) / 100; }
          let montoDest = null, orig = null;
          if (cd !== ch) { const v = convert(monto, cd, ch); if (v == null) { echo(text); needTc(); break; } montoDest = Math.round(v * 100) / 100; orig = { monto, moneda: cd, tc: rate() }; }
          const ts1 = r.when ? Math.min(r.when, Date.now()) : Date.now(); markFresh(ts1);
          const tid = await store.add({ ts: ts1, tipo: "tr", monto, montoDest, orig, desc: "", cat: "Transferencia", texto: text.trim(), desde: r.desde, hacia: r.hacia });
          if (tid && awayT) { echo(text); say(`✓ Transferencia registrada de <b>${esc(accName(r.desde))}</b> a <b>${esc(accName(r.hacia))}</b>: ${esc(fmt(monto, cd))}. La ves en el chat de esas dos cuentas.<div class="opts row"><button class="opt" type="button" data-chat="${esc(r.desde)}">Ver chat de ${esc(accName(r.desde))}</button></div>`); }
          if (tid) toast(`Transferencia registrada: ${fmt(monto, cd)}`, async () => { await store.remove(tid); });
          coin("drop");
          break;
        }
        case "cuentas": say(cuentasHtml()); break;
        case "saldo": say(sel === "all" ? cuentasHtml() : `En <b>${esc(accName(sel))}</b> tienes <b>${esc(fmt(totals(sel).saldo, accCur(sel)))}</b>`); break;
        case "resumen": say(resumenHtml()); break;
        case "ayuda": say(AYUDA); break;
        case "diag": say(diagnose(r.kind)); break;
        case "q": say(answerQuery(r)); break;
        case "fix": await applyFix(r); break;
        case "pro": runAction(r.what); break;
        case "hola": say(r.gracias ? "¡De nada! Aquí estoy cuando registres algo." : `¡Hola${userName ? ", " + esc(userName) : ""}! Cuéntame qué gastaste o qué te entró, o toca un botón de abajo.`); setMood("big", 1500); break;
        case "tr-ask": {
          echo(text);
          startFlow("transferir", { d: { monto: r.monto, cur: r.cur, desde: r.desde, hacia: r.hacia } });
          break;
        }
        case "delast": {
          const last = movs.filter((m) => sel === "all" || touches(m, sel)).sort((a, b) => b.ts - a.ts)[0];
          if (!last) { say("No hay movimientos para eliminar en esta cuenta."); break; }
          startFlow("delmov", { d: { id: last.id } });
          break;
        }
        case "sin-metas": say("Quité las <b>metas de ahorro</b> de CAJA. Si pasaste plata a otra cuenta, regístralo como transferencia: <b>pasé 100 de BCP a Ahorros</b>."); break;
        case "deuda": {
          pendingDebt = r;
          const amt = esc(fmt(r.monto, r.cur || accCur(sel)));
          say(r.tipo === "debo"
            ? `Le debes <b>${amt}</b> a <b>${esc(r.quien)}</b>. ¿Ya le pagaste?<div class="opts row"><button class="opt primary" type="button" data-debt="pay">Sí, registrar el pago</button><button class="opt" type="button" data-debt="later">Todavía no</button></div>`
            : `<b>${esc(r.quien)}</b> te debe <b>${amt}</b>. ¿Ya te pagó?<div class="opts row"><button class="opt primary" type="button" data-debt="pay">Sí, registrar el cobro</button><button class="opt" type="button" data-debt="later">Todavía no</button></div>`);
          break;
        }
        case "undo": {
          const last = movs.filter((m) => sel === "all" || touches(m, sel)).sort((a, b) => b.ts - a.ts)[0];
          if (!last) { say("No hay nada que deshacer aquí."); break; }
          await store.remove(last.id); await releaseFijo(last); if (last.foto) await dropFoto(last.foto);
          say(`Borrado: ${esc(last.texto)}${last.foto ? " (y la foto de su voucher)" : ""}`);
          break;
        }
        case "ren": {
          const id = r.ids[0];
          if (!id || !r.nombre) { say("No encontré esa cuenta. Escribe <b>cuentas</b> para ver los nombres."); break; }
          const old = accName(id);
          await store.save({ cuentas: cuentas.map((c) => (c.id === id ? { ...c, nombre: r.nombre } : c)) });
          say(`<b>${esc(old)}</b> ahora es <b>${esc(r.nombre)}</b>.`);
          break;
        }
        case "del": {
          const id = r.ids[0];
          if (!id) { say("No encontré esa cuenta. Escribe <b>cuentas</b> para ver los nombres."); break; }
          pendingDelete = id;
          const n = movs.filter((m) => touches(m, id) && !(m.tipo === "tr" && acc(m.desde === id ? m.hacia : m.desde) && (m.desde === id ? m.hacia : m.desde) !== id)).length;
          const ntr = movs.filter((m) => touches(m, id)).length - n;
          say(`¿Elimino la cuenta <b>${esc(accName(id))}</b> y sus ${n} movimiento${n === 1 ? "" : "s"}? No se puede deshacer.${ntr ? `\n<span class="tk-sub">Las ${ntr} transferencia${ntr === 1 ? "" : "s"} con tus otras cuentas se conservan, para que sus saldos no cambien.</span>` : ""}<div class="opts row"><button class="opt primary" type="button" data-accdelok="${esc(id)}">Sí, eliminar</button><button class="opt" type="button" data-accdelno="1">Cancelar</button></div>`);
          break;
        }
        case "del-ok": {
          if (!pendingDelete) { say("Primero escribe <b>borrar cuenta</b> y el nombre."); break; }
          if (pendingDelete.libro) {
            const id = pendingDelete.libro; pendingDelete = null;
            const name = libro(id).nombre;
            if (id === activo) setLibro(libros.find((l) => l.id !== id).id);
            syncActive();
            await store.deleteLibro(id);
            say(`Borré el recuento <b>${esc(name)}</b>.`);
            break;
          }
          const id = pendingDelete; pendingDelete = null;
          const name = await deleteAccount(id);
          say(`Eliminé la cuenta <b>${esc(name)}</b>.`);
          break;
        }
        case "reset": pendingReset = true; say(`¿Seguro? En <b>${esc(libro(activo).nombre)}</b> se borran ${cuentas.length} cuentas, ${movs.length} movimientos y topes.\nEscribe <b>sí, reiniciar</b> para confirmar.`); break;
        case "reset-ok":
          if (!pendingReset) { say("Primero escribe <b>reiniciar</b>."); break; }
          pendingReset = false;
          for (const m of [...movs]) await store.remove(m.id);
          await store.save({ cuentas: [], limites: {} });
          ephemeral = []; setSel("all");
          say("Caja vacía. Arranca con <b>nueva cuenta Efectivo 200</b>.");
          break;
        default: if (/(^|\s)0+([.,]0+)?(\s|$)/.test(String(text || ""))) { say("El monto tiene que ser mayor que 0."); break; }
          say(`No entendí <b>${esc(String(text || "").slice(0, 40))}</b>.\nPara registrar algo incluye el monto, por ejemplo <b>pagué 12 de taxi</b>. Para borrar el último movimiento escribe <b>elimínalo</b>, o escribe <b>ayuda</b>.`);
      }
    } catch (e) {
      say(`No pude guardar eso (${esc((e && (e.message || e.code)) || "error")}). Inténtalo otra vez.`);
    }
  }

  // ---------- exports (PDF / Excel) ----------
  const LIBS = {
    excel: [["lib/exceljs.min.js", "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js"]],
    pdf: [["lib/jspdf.umd.min.js", "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js"], ["lib/jspdf.plugin.autotable.min.js", "https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js"]],
  };
  const loaded = {};
  function loadScript(src) {
    if (!loaded[src]) loaded[src] = new Promise((ok, ko) => {
      const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { delete loaded[src]; ko(new Error("No pude cargar la librería")); };
      document.head.append(s);
    });
    return loaded[src];
  }
  const loadLibs = async (k) => {
    for (const alts of LIBS[k]) {
      let err = null;
      for (const u of alts) { try { await loadScript(u); err = null; break; } catch (e) { err = e; } }
      if (err) throw new Error("No pude cargar la librería" + (navigator.onLine === false ? " y no hay internet" : ""));
    }
    if (k === "pdf" && !(window.jspdf && window.jspdf.jsPDF)) throw new Error("La librería de PDF no respondió");
    if (k === "excel" && !window.ExcelJS) throw new Error("La librería de Excel no respondió");
  };
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function parsePeriod(low) {
    const now = new Date();
    if (/\b(todo|completo|historial|total)\b/.test(low.replace(/todos los recuentos/, ""))) return { from: 0, to: Infinity, label: "Todo el historial", slug: "historial" };
    let y = now.getFullYear(), mo = now.getMonth();
    const ym = low.match(/\b(20\d\d)\b/);
    const mi = MESES.findIndex((m) => low.includes(m) || (m === "septiembre" && low.includes("setiembre")));
    if (/mes pasado|mes anterior/.test(low)) { mo -= 1; if (mo < 0) { mo = 11; y -= 1; } }
    else if (mi >= 0) { mo = mi; if (ym) y = +ym[1]; else if (mi > now.getMonth()) y -= 1; }
    else if (ym && !/mes/.test(low)) return { from: new Date(+ym[1], 0, 1).getTime(), to: new Date(+ym[1] + 1, 0, 1).getTime(), label: "Año " + ym[1], slug: ym[1] };
    return { from: new Date(y, mo, 1).getTime(), to: new Date(y, mo + 1, 1).getTime(), label: cap(MESES[mo]) + " " + y, slug: MESES[mo] + "-" + y, month: true };
  }
  // ---------- per-account statements (each account alone, in its own currency) ----------
  function reportData(per, id) {
    const c = acc(id), cur = c.moneda;
    let bal = c.inicial || 0, open = null;
    const rows = [];
    for (const m of [...movs].sort((x, y) => x.ts - y.ts)) {
      if (!touches(m, id)) continue;
      let delta, tipo, desc, cat = m.cat;
      if (m.tipo === "tr") {
        if (m.desde === id && m.hacia === id) continue;
        if (m.desde === id) { delta = -m.monto; tipo = "Transferencia enviada"; desc = `A ${accName(m.hacia)}`; }
        else { delta = m.montoDest != null ? m.montoDest : m.monto; tipo = "Transferencia recibida"; desc = `Desde ${accName(m.desde)}`; }
        cat = "Transferencia";
      } else { delta = m.tipo === "in" ? m.monto : -m.monto; tipo = m.tipo === "in" ? "Ingreso" : "Gasto"; desc = m.desc || m.texto || cap(cat || "") || tipo; cat = cat || "Otros"; }
      if (m.ts < per.from) { bal += delta; continue; }
      if (m.ts >= per.to) break;
      if (open === null) open = bal;
      bal += delta;
      rows.push({ fecha: new Date(m.ts), tipo, cat, desc, entra: delta > 0 ? delta : 0, sale: delta < 0 ? -delta : 0, saldo: bal,
        nota: m.orig ? `${SYM[m.orig.moneda]} ${num(m.orig.monto)} a TC ${m.orig.tc.toFixed(3)}` : "" });
    }
    if (open === null) open = bal;
    let inn = 0, out = 0, trIn = 0, trOut = 0; const cats = {}, months = {};
    for (const r of rows) {
      if (r.tipo === "Ingreso") inn += r.entra; else if (r.tipo === "Gasto") { out += r.sale; (cats[r.cat] = cats[r.cat] || { v: 0, n: 0 }); cats[r.cat].v += r.sale; cats[r.cat].n++; }
      else if (r.tipo === "Transferencia recibida") trIn += r.entra; else trOut += r.sale;
      const k = `${r.fecha.getFullYear()}-${String(r.fecha.getMonth() + 1).padStart(2, "0")}`;
      const mo = (months[k] = months[k] || { k, label: cap(MESES[r.fecha.getMonth()]) + " " + r.fecha.getFullYear(), inn: 0, out: 0, tr: 0, n: 0 });
      mo.n++; if (r.tipo === "Ingreso") mo.inn += r.entra; else if (r.tipo === "Gasto") mo.out += r.sale; else mo.tr += r.entra - r.sale;
    }
    const catRows = Object.entries(cats).sort((a, b) => b[1].v - a[1].v).map(([k, x]) => ({ cat: k, v: x.v, n: x.n, pct: out ? x.v / out : 0, tope: per.month ? limites[k] || null : null }));
    const first = rows.length ? rows[0].fecha : null, last = rows.length ? rows[rows.length - 1].fecha : null;
    const days = per.month ? Math.max(1, Math.min(new Date().getTime(), per.to - 1) - per.from) / 864e5 : first ? Math.max(1, (last - first) / 864e5 + 1) : 1;
    return { per, libro: (libro(activo) || {}).nombre || "Recuento", id, cuenta: c.nombre, cur, open, close: bal, inn, out, trIn, trOut, rows, catRows,
      months: Object.values(months).sort((a, b) => a.k.localeCompare(b.k)), avgDay: out / Math.max(1, Math.ceil(days)), biggest: rows.filter((r) => r.tipo === "Gasto").sort((a, b) => b.sale - a.sale)[0] || null };
  }
  const fechaLarga = (d) => d.toLocaleDateString("es-PE", { day: "2-digit", month: "2-digit", year: "numeric" }) + " " + d.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false });
  const perRange = (per) => per.from === 0 ? "Todo el historial" : `${new Date(per.from).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" })} al ${new Date(Math.min(per.to - 1, Date.now())).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" })}`;

  // the app's own icon on every report (CAJA's green vault); null if it can't be read
  let logoP = null;
  const logoData = () => (logoP = logoP || fetch("icon-192.png").then((r) => (r.ok ? r.blob() : null)).then((b) => b && /^image\//.test(b.type) ? new Promise((res) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = () => res(null); f.readAsDataURL(b); }) : null).catch(() => null));
  // v76: one model for the three formats — the balance always adds up (inicio + entra − sale = final)
  // and every income/expense sits in the timeline with the balance it left
  function repModel(R) {
    const entra = R.inn + R.trIn, sale = R.out + R.trOut;
    const incats = {};
    // "de dónde vino": the category, or the source itself when the category is just "Ingreso"
    for (const r of R.rows) if (r.tipo === "Ingreso") { const gen = !r.cat || /^(ingreso|ingresos|otros)$/i.test(r.cat), k = gen ? (r.desc || "Otros") : r.cat; (incats[k] = incats[k] || { v: 0, n: 0, byDesc: gen && !!r.desc && !r.nota }); incats[k].v += r.entra; incats[k].n++; }
    const inRows = Object.entries(incats).sort((a, b) => b[1].v - a[1].v).map(([k, x]) => ({ cat: k, v: x.v, n: x.n, pct: R.inn ? x.v / R.inn : 0, byDesc: x.byDesc }));
    const ok = Math.abs(R.open + entra - sale - R.close) < 0.005;
    const label = (r) => r.tipo === "Ingreso" ? "Ingreso" : r.tipo === "Gasto" ? "Gasto" : r.entra ? "Transf. recibida" : "Transf. enviada";
    const dk = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`, days = [], dmap = {};
    for (const r of R.rows) { const k = dk(r.fecha); let d = dmap[k]; if (!d) { d = dmap[k] = { d: r.fecha, rows: [], inn: 0, out: 0 }; days.push(d); } d.rows.push(r); d.inn += r.entra; d.out += r.sale; }
    let topDay = null; for (const d of days) { const g = d.rows.reduce((a, r) => a + (r.tipo === "Gasto" ? r.sale : 0), 0); if (g > 0 && (!topDay || g > topDay.v)) topDay = { d: d.d, v: g }; }
    const t0 = R.per.from || (R.rows.length ? R.rows[0].fecha.getTime() - 864e5 : Date.now() - 864e5), t1 = Math.max(t0 + 1, Math.min(R.per.to === Infinity ? Date.now() : R.per.to - 1, Date.now()), R.rows.length ? R.rows[R.rows.length - 1].fecha.getTime() : 0);
    const series = [{ t: t0, v: R.open }, ...R.rows.map((r) => ({ t: r.fecha.getTime(), v: r.saldo })), { t: t1, v: R.close }];
    const dayTxt = (d, yr) => cap(d.toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long", ...(yr ? { year: "numeric" } : {}) }));
    // the month before, to compare (only for monthly reports and when that month had movements)
    let cmp = null;
    if (R.per.month) {
      const d0 = new Date(R.per.from), pf = new Date(d0.getFullYear(), d0.getMonth() - 1, 1);
      const P = reportData({ from: pf.getTime(), to: R.per.from, label: cap(MESES[pf.getMonth()]) + " " + pf.getFullYear(), slug: "", month: true }, R.id);
      if (P.rows.length) cmp = { mes: MESES[pf.getMonth()], corto: MESES[pf.getMonth()].slice(0, 3), inn: P.inn, out: P.out, cats: Object.fromEntries(P.catRows.map((c) => [c.cat, c.v])) };
    }
    const pctD = (now, before) => (before > 0 ? (now - before) / before : now > 0 ? null : 0);
    const cmpTxt = (now, before, plain) => { const p = pctD(now, before); return p === null ? "nuevo" : p === 0 ? "igual" : (p > 0 ? (plain ? "+" : "▲ ") : (plain ? "-" : "▼ ")) + Math.round(Math.abs(p) * 100) + "%"; };
    return { cmp, pctD, cmpTxt, days, topDay, series, t0, t1, dayTxt, entra, sale, inRows, outRows: R.catRows, ok, label, nIn: R.rows.filter((r) => r.tipo === "Ingreso").length, nOut: R.rows.filter((r) => r.tipo === "Gasto").length };
  }
  const REP = { DARK: "#08150f", DEEP: "#0b2e19", GREEN: "#0f4a27", ACC: "#17803b", GOLD: "#e3c27e", GOLD2: "#b8913f", INK: "#10201a", MUTED: "#5f7268", LINE: "#dfe8e2", BAND: "#f2f7f3", PAPER: "#ffffff", IN: "#148a45", OUT: "#c4323c", TR: "#46617a" };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const argb = (h) => "FF" + h.slice(1).toUpperCase();

  async function buildExcel(R) {
    await loadLibs("excel");
    const M = repModel(R), wb = new window.ExcelJS.Workbook(), now = new Date();
    wb.creator = "CAJA"; wb.created = now;
    const SYMX = R.cur === "USD" ? "US$" : "S/";
    const MONEY = `"${SYMX} "#,##0.00;-"${SYMX} "#,##0.00;"–"`;
    const C = Object.fromEntries(Object.entries(REP).map(([k, v]) => [k, argb(v)]));
    const fill = (c) => ({ type: "pattern", pattern: "solid", fgColor: { argb: c } });
    const thin = { style: "thin", color: { argb: C.LINE } };
    const logo = await logoData();
    const fmtDate = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    const r2 = (v) => Math.round(v * 100) / 100;
    // ---- hoja Movimientos: la línea de tiempo con su saldo (fórmulas vivas) ----
    const ws = wb.addWorksheet("Resumen", { views: [{ showGridLines: false }] });
    const mv = wb.addWorksheet("Movimientos", { views: [{ state: "frozen", ySplit: 4, showGridLines: false }] });
    mv.columns = [{ width: 17 }, { width: 17 }, { width: 18 }, { width: 42 }, { width: 15 }, { width: 15 }, { width: 16 }];
    mv.mergeCells("A1:G1"); Object.assign(mv.getCell("A1"), { value: `Movimientos · ${R.cuenta} · ${R.per.label}` });
    mv.getCell("A1").font = { bold: true, size: 13, color: { argb: "FFFFFFFF" } }; mv.getCell("A1").fill = fill(C.GREEN); mv.getCell("A1").alignment = { vertical: "middle", indent: 1 }; mv.getRow(1).height = 30;
    mv.getCell("A1").border = { bottom: { style: "thick", color: { argb: C.GOLD } } };
    mv.mergeCells("A3:F3"); mv.getCell("A3").value = "Saldo al inicio del periodo"; mv.getCell("A3").alignment = { horizontal: "right" }; mv.getCell("A3").font = { bold: true, color: { argb: C.MUTED } };
    mv.getCell("G3").value = r2(R.open); mv.getCell("G3").numFmt = MONEY; mv.getCell("G3").font = { bold: true }; mv.getCell("G3").fill = fill(C.BAND);
    const hd = mv.getRow(4); hd.values = ["Fecha", "Tipo", "Categoría", "Descripción", "Entra", "Sale", "Saldo"]; hd.height = 20;
    hd.eachCell((c, i) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = fill(C.DEEP); c.alignment = { vertical: "middle", horizontal: i >= 5 ? "right" : "left" }; c.border = { bottom: { style: "medium", color: { argb: C.GOLD } } }; });
    const F0 = 5;
    R.rows.forEach((r, i) => {
      const n = F0 + i, row = mv.getRow(n);
      row.values = [fmtDate(r.fecha), M.label(r), r.cat || "", r.desc + (r.nota ? ` (${r.nota})` : ""), r.entra ? r2(r.entra) : null, r.sale ? r2(r.sale) : null, { formula: `${i ? "G" + (n - 1) : "$G$3"}+N(E${n})-N(F${n})`, result: r2(r.saldo) }];
      row.getCell(1).numFmt = "dd/mm/yyyy hh:mm"; row.getCell(1).alignment = { horizontal: "left" };
      [1, 3].forEach((k) => (row.getCell(k).font = { color: { argb: C.MUTED } }));
      row.getCell(2).font = { bold: true, color: { argb: r.tipo === "Ingreso" ? C.IN : r.tipo === "Gasto" ? C.OUT : C.TR } };
      [5, 6, 7].forEach((k) => (row.getCell(k).numFmt = MONEY));
      row.getCell(5).font = { bold: true, color: { argb: r.tipo === "Ingreso" ? C.IN : C.TR } }; row.getCell(6).font = { bold: true, color: { argb: r.tipo === "Gasto" ? C.OUT : C.TR } }; row.getCell(7).font = { bold: true };
      for (let k = 1; k <= 7; k++) { if (i % 2) row.getCell(k).fill = fill(C.BAND); row.getCell(k).border = { bottom: thin }; }
    });
    const L = F0 + Math.max(R.rows.length, 1) - 1;
    if (!R.rows.length) { mv.getCell(`A${F0}`).value = "Sin movimientos en este periodo"; mv.getCell(`A${F0}`).font = { italic: true, color: { argb: C.MUTED } }; }
    const TR = L + 1, tr = mv.getRow(TR);
    tr.values = ["", "", "", "Totales del periodo", { formula: `SUM(E${F0}:E${L})`, result: r2(M.entra) }, { formula: `SUM(F${F0}:F${L})`, result: r2(M.sale) }, { formula: `G3+E${TR}-F${TR}`, result: r2(R.close) }];
    tr.font = { bold: true }; tr.height = 20;
    for (let k = 1; k <= 7; k++) { const c = tr.getCell(k); c.border = { top: { style: "medium", color: { argb: C.GOLD } } }; if (k >= 5) c.numFmt = MONEY; }
    tr.getCell(5).font = { bold: true, color: { argb: C.IN } }; tr.getCell(6).font = { bold: true, color: { argb: C.OUT } }; tr.getCell(7).fill = fill(C.GREEN); tr.getCell(7).font = { bold: true, color: { argb: C.GOLD } };
    if (R.rows.length) mv.autoFilter = { from: "A4", to: `G${L}` };
    // ---- hoja Resumen: el cuadre y de dónde vino / en qué se fue (todo con fórmulas a Movimientos) ----
    ws.columns = [{ width: 30 }, { width: 18 }, { width: 10 }, { width: 9 }, { width: 3 }, { width: 30 }, { width: 18 }, { width: 10 }, { width: 9 }];
    ws.mergeCells("A1:I1"); const t1 = ws.getCell("A1");
    t1.value = (logo ? "\u2003\u2003\u2003" : "") + `CAJA · ${R.cuenta}`; t1.font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } }; t1.fill = fill(C.GREEN);
    t1.alignment = { vertical: "middle", indent: 1 }; t1.border = { bottom: { style: "thick", color: { argb: C.GOLD } } }; ws.getRow(1).height = 42;
    if (logo) { try { ws.addImage(wb.addImage({ base64: logo, extension: "png" }), { tl: { col: 0.08, row: 0.1 }, ext: { width: 38, height: 38 } }); } catch (e) {} }
    ws.mergeCells("A2:I2"); ws.getCell("A2").value = `Estado de cuenta · ${R.per.label} · ${perRange(R.per)}`; ws.getCell("A2").font = { color: { argb: C.MUTED } };
    const head = (cell, txt, col) => { const c = ws.getCell(cell); c.value = txt; c.font = { bold: true, size: 12, color: { argb: col || C.INK } }; };
    head("A4", "Cuadre del periodo");
    const MV = "Movimientos!";
    const cuadre = [
      ["Saldo al inicio", { formula: `${MV}G3`, result: r2(R.open) }, C.INK],
      ["(+) Ingresos", { formula: `SUMIFS(${MV}E:E,${MV}B:B,"Ingreso")`, result: r2(R.inn) }, C.IN],
      ["(−) Gastos", { formula: `SUMIFS(${MV}F:F,${MV}B:B,"Gasto")`, result: r2(R.out) }, C.OUT],
    ];
    if (R.trIn || R.trOut) cuadre.push(["(+) Transferencias recibidas", { formula: `SUMIFS(${MV}E:E,${MV}B:B,"Transf. recibida")`, result: r2(R.trIn) }, C.TR], ["(−) Transferencias enviadas", { formula: `SUMIFS(${MV}F:F,${MV}B:B,"Transf. enviada")`, result: r2(R.trOut) }, C.TR]);
    let rr = 5;
    for (const [k, v, col] of cuadre) {
      ws.getCell(`A${rr}`).value = k; ws.getCell(`A${rr}`).font = { color: { argb: C.MUTED } };
      const c = ws.getCell(`B${rr}`); c.value = v; c.numFmt = MONEY; c.font = { bold: true, size: 12, color: { argb: col } }; c.alignment = { horizontal: "right" };
      for (const x of ["A", "B"]) { ws.getCell(`${x}${rr}`).border = { bottom: thin }; ws.getCell(`${x}${rr}`).fill = fill(C.BAND); }
      rr++;
    }
    const first = 5, lastC = rr - 1;
    const signs = cuadre.map(([k], i) => (/\(−\)/.test(k) ? "-" : "+") + `B${first + i}`).join("").replace(/^\+/, "");
    ws.getCell(`A${rr}`).value = "(=) Saldo final"; ws.getCell(`B${rr}`).value = { formula: signs, result: r2(R.close) };
    for (const x of ["A", "B"]) { const c = ws.getCell(`${x}${rr}`); c.fill = fill(C.GREEN); c.font = { bold: true, size: 13, color: { argb: x === "B" ? C.GOLD : "FFFFFFFF" } }; c.border = { top: { style: "medium", color: { argb: C.GOLD } } }; }
    ws.getCell(`B${rr}`).numFmt = MONEY; ws.getCell(`B${rr}`).alignment = { horizontal: "right" }; ws.getRow(rr).height = 24;
    ws.getCell(`A${rr + 1}`).value = M.ok ? "✓ Cuadra con el saldo de la cuenta" : "Revisa: no cuadra con el saldo de la cuenta"; ws.getCell(`A${rr + 1}`).font = { italic: true, size: 9, color: { argb: M.ok ? C.IN : C.OUT } };
    ws.getCell(`A${rr + 2}`).value = `${M.nIn} ingreso${M.nIn === 1 ? "" : "s"} · ${M.nOut} gasto${M.nOut === 1 ? "" : "s"} · gasto promedio por día ${fmt(R.avgDay, R.cur)}`; ws.getCell(`A${rr + 2}`).font = { size: 9, color: { argb: C.MUTED } };
    // categorías lado a lado
    const catTable = (col0, title, rows, total, color, colIdx, tipo) => {
      const cs = String.fromCharCode(64 + col0), cv = String.fromCharCode(65 + col0), cp = String.fromCharCode(66 + col0), cn = String.fromCharCode(67 + col0);
      let r0 = rr + 9 + (M.cmp ? 2 : 0); head(`${cs}${r0}`, title, color); r0++;
      const h = [["Categoría", cs], ["Monto", cv], ["%", cp], ["Mov.", cn]];
      for (const [t, c] of h) { const x = ws.getCell(`${c}${r0}`); x.value = t; x.font = { bold: true, color: { argb: "FFFFFFFF" } }; x.fill = fill(C.DEEP); x.alignment = { horizontal: c === cs ? "left" : "right" }; }
      const top = r0 + 1;
      rows.forEach((x, i) => {
        const n = top + i;
        ws.getCell(`${cs}${n}`).value = x.cat;
        const v = ws.getCell(`${cv}${n}`); v.value = { formula: `SUMIFS(${MV}${colIdx}:${colIdx},${MV}B:B,"${tipo}",${MV}${x.byDesc ? "D" : "C"}:${x.byDesc ? "D" : "C"},${cs}${n})`, result: r2(x.v) }; v.numFmt = MONEY; v.font = { bold: true, color: { argb: color } };
        const p = ws.getCell(`${cp}${n}`); p.value = { formula: `IF(${cv}$${top + rows.length}=0,0,${cv}${n}/${cv}$${top + rows.length})`, result: x.pct }; p.numFmt = "0%"; p.font = { color: { argb: C.MUTED } };
        ws.getCell(`${cn}${n}`).value = x.n; ws.getCell(`${cn}${n}`).font = { color: { argb: C.MUTED } };
        for (const c of [cs, cv, cp, cn]) { ws.getCell(`${c}${n}`).border = { bottom: thin }; if (i % 2) ws.getCell(`${c}${n}`).fill = fill(C.BAND); }
      });
      const tn = top + rows.length;
      ws.getCell(`${cs}${tn}`).value = "Total"; ws.getCell(`${cs}${tn}`).font = { bold: true };
      const tv = ws.getCell(`${cv}${tn}`); tv.value = rows.length ? { formula: `SUM(${cv}${top}:${cv}${tn - 1})`, result: r2(total) } : 0; tv.numFmt = MONEY; tv.font = { bold: true, color: { argb: color } };
      for (const c of [cs, cv, cp, cn]) ws.getCell(`${c}${tn}`).border = { top: { style: "medium", color: { argb: C.GOLD } } };
      if (!rows.length) { ws.getCell(`${cs}${top}`).value = "—"; }
      else try { ws.addConditionalFormatting({ ref: `${cv}${top}:${cv}${tn - 1}`, rules: [{ type: "dataBar", priority: 1, gradient: false, cfvo: [{ type: "num", value: 0 }, { type: "max" }], color: { argb: color === C.IN ? "FF9FDDB5" : "FFF2B3B8" } }] }); } catch (e) {}
    };
    // destacados
    head(`A${rr + 4}`, "Destacados");
    const hl = [["Gasto más grande", R.biggest ? R.biggest.sale : 0, R.biggest ? `${R.biggest.desc} · ${R.biggest.fecha.toLocaleDateString("es-PE", { day: "numeric", month: "short" })}` : "Sin gastos", C.OUT],
      ["Día de más gasto", M.topDay ? M.topDay.v : 0, M.topDay ? M.dayTxt(M.topDay.d) : "Sin gastos", C.OUT],
      ["Gasto promedio por día", R.avgDay, `${M.days.length} día${M.days.length === 1 ? "" : "s"} con movimientos`, C.INK]];
    if (M.cmp) hl.push([`Ingresos en ${M.cmp.mes}`, M.cmp.inn, `Este periodo: ${fmt(R.inn, R.cur)} (${M.cmpTxt(R.inn, M.cmp.inn, 1)})`, C.IN], [`Gastos en ${M.cmp.mes}`, M.cmp.out, `Este periodo: ${fmt(R.out, R.cur)} (${M.cmpTxt(R.out, M.cmp.out, 1)}) · ${R.out > M.cmp.out ? "gastaste " + fmt(R.out - M.cmp.out, R.cur) + " más" : R.out < M.cmp.out ? "gastaste " + fmt(M.cmp.out - R.out, R.cur) + " menos" : "igual"}`, C.OUT]);
    hl.forEach(([k, v, sub, col], i) => {
      const n = rr + 5 + i;
      ws.getCell(`A${n}`).value = k; ws.getCell(`A${n}`).font = { color: { argb: C.MUTED } };
      const c = ws.getCell(`B${n}`); c.value = r2(v); c.numFmt = MONEY; c.font = { bold: true, color: { argb: col } }; c.alignment = { horizontal: "right" };
      ws.mergeCells(`C${n}:I${n}`); ws.getCell(`C${n}`).value = sub; ws.getCell(`C${n}`).font = { italic: true, color: { argb: C.MUTED } };
      for (const x of ["A", "B", "C"]) { ws.getCell(`${x}${n}`).border = { bottom: thin }; ws.getCell(`${x}${n}`).fill = fill(C.BAND); }
    });
    catTable(1, "¿De dónde vino? · Ingresos", M.inRows, R.inn, C.IN, "E", "Ingreso");
    catTable(6, "¿En qué se fue? · Gastos", M.outRows, R.out, C.OUT, "F", "Gasto");
    for (const w of [ws, mv]) {
      w.pageSetup = { orientation: w === mv ? "landscape" : "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .4, right: .4, top: .5, bottom: .6, header: .3, footer: .3 } };
      w.headerFooter = { oddFooter: `&LCAJA · ${R.cuenta} · ${R.per.label}&RPágina &P de &N` };
    }
    mv.pageSetup.printTitlesRow = "4:4";
    const buf = await wb.xlsx.writeBuffer();
    return new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  const clean31 = (s) => String(s || "Cuenta").replace(/[\[\]*?:\/\\]/g, " ").slice(0, 31) || "Cuenta";

  // PDF: encabezado verde, cuadre, de dónde vino / en qué se fue, y la línea de tiempo con el saldo
  async function buildPdf(R) {
    await loadLibs("pdf");
    const M = repModel(R), { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const clean = (s) => String(s ?? "").replace(/[−–—]/g, "-").replace(/→/g, ">").replace(/[“”]/g, '"').replace(/[^\x20-\xFF\n]/g, "").replace(/\s+\n/g, "\n").trim();
    const money = (v) => clean(fmt(v, R.cur));
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), Mg = 36;
    const K = Object.fromEntries(Object.entries(REP).map(([k, v]) => [k, rgb(v)]));
    const logoImg = await logoData(), now = new Date();
    doc.setFillColor(...K.DARK); doc.rect(0, 0, W, 74, "F"); doc.setFillColor(...K.GREEN); doc.rect(0, 0, W * 0.62, 74, "F"); doc.setFillColor(...K.GOLD); doc.rect(0, 74, W, 2.5, "F");
    let lx = Mg;
    if (logoImg) { try { doc.addImage(logoImg, "PNG", Mg, 17, 40, 40, "cajalogo", "FAST"); lx = Mg + 50; } catch (e) {} }
    doc.setFont("helvetica", "bold"); doc.setFontSize(17); doc.setTextColor(255, 255, 255); doc.text("CAJA", lx, 36);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...K.GOLD); doc.text("ESTADO DE CUENTA", lx, 50, { charSpace: 1.2 });
    doc.setFont("helvetica", "bold"); doc.setFontSize(14); doc.setTextColor(255, 255, 255); doc.text(clean(R.cuenta), W - Mg, 34, { align: "right" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(200, 225, 208); doc.text(clean(R.per.from === 0 ? "Todo el historial" : `${R.per.label} · ${perRange(R.per)}`), W - Mg, 50, { align: "right" });
    // cuadre: inicio (+) entra (−) sale (=) final
    let y = 96;
    doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); doc.setTextColor(...K.INK); doc.text("CUADRE DEL PERIODO", Mg, y, { charSpace: .8 }); y += 10;
    const tr = R.trIn || R.trOut;
    const boxes = [["Saldo al inicio", money(R.open), K.INK, null], ["Ingresos", money(R.inn), K.IN, "+"], ["Gastos", money(R.out), K.OUT, "-"]];
    if (tr) boxes.push(["Transferencias", (R.trIn - R.trOut < 0 ? "-" : "+") + money(Math.abs(R.trIn - R.trOut)), K.TR, R.trIn - R.trOut < 0 ? "-" : "+"]);
    boxes.push(["Saldo final", money(R.close), K.GOLD, "="]);
    const gap = 16, bw = (W - 2 * Mg - gap * (boxes.length - 1)) / boxes.length, bh = 54;
    boxes.forEach(([k, v, col, op], i) => {
      const x = Mg + i * (bw + gap), fin = i === boxes.length - 1;
      if (op) { doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(...K.GOLD2); doc.text(op === "-" ? "-" : op, x - gap / 2, y + bh / 2 + 4.5, { align: "center" }); }
      doc.setFillColor(...(fin ? K.GREEN : K.BAND)); doc.setDrawColor(...(fin ? K.GOLD : K.LINE)); doc.setLineWidth(fin ? 1.2 : .7); doc.roundedRect(x, y, bw, bh, 7, 7, "FD");
      doc.setFont("helvetica", "bold"); doc.setFontSize(7.3); doc.setTextColor(...(fin ? [200, 225, 208] : K.MUTED)); doc.text(k.toUpperCase(), x + 9, y + 17, { charSpace: .5 });
      let fs = 13.5; doc.setFontSize(fs); while (doc.getTextWidth(v) > bw - 16 && fs > 8) doc.setFontSize(--fs);
      doc.setTextColor(...col); doc.text(v, x + 9, y + 39);
    });
    y += bh + 14;
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...(M.ok ? K.IN : K.OUT));
    doc.text(clean(`${M.ok ? "Cuadra" : "No cuadra"}: ${money(R.open)} + ${money(M.entra)} que entró - ${money(M.sale)} que salió = ${money(R.close)}`), Mg, y);
    doc.setTextColor(...K.MUTED); doc.text(clean(`${M.nIn} ingreso${M.nIn === 1 ? "" : "s"} · ${M.nOut} gasto${M.nOut === 1 ? "" : "s"} · promedio ${money(R.avgDay)}/día`), W - Mg, y, { align: "right" });
    if (M.cmp) {
      y += 13; const c = M.cmp, dOut = R.out - c.out; doc.setFontSize(8.5); let xx = Mg;
      for (const [t, col] of [[`Frente a ${c.mes}: `, K.MUTED], [Math.abs(dOut) < 0.005 ? "gastaste lo mismo" : `gastaste ${money(Math.abs(dOut))} ${dOut > 0 ? "más" : "menos"} (${M.cmpTxt(R.out, c.out, 1)})`, dOut > 0 ? K.OUT : K.IN], [`·  ingresos ${M.cmpTxt(R.inn, c.inn, 1)} (${money(c.inn)} en ${c.mes})`, R.inn >= c.inn ? K.IN : K.OUT]]) {
        doc.setFont("helvetica", col === K.MUTED ? "normal" : "bold"); doc.setTextColor(...col); doc.text(clean(t), xx, y); xx += doc.getTextWidth(clean(t)) + 5; }
    }
    y += 16;
    // destacados (izq.) y cómo se movió el saldo (der.)
    const hw = 170, hlist = [["GASTO MÁS GRANDE", R.biggest ? money(R.biggest.sale) : "-", R.biggest ? clean(R.biggest.desc) : "Sin gastos"], ["DÍA DE MÁS GASTO", M.topDay ? money(M.topDay.v) : "-", M.topDay ? clean(M.dayTxt(M.topDay.d)) : "Sin gastos"], ["PROMEDIO POR DÍA", money(R.avgDay), `${M.days.length} día${M.days.length === 1 ? "" : "s"} con movimientos`]];
    hlist.forEach(([k, v, sub], i) => {
      const by = y + i * 38;
      doc.setFillColor(...K.BAND); doc.setDrawColor(...K.LINE); doc.setLineWidth(.6); doc.roundedRect(Mg, by, hw, 33, 5, 5, "FD");
      doc.setFillColor(...(i < 2 ? K.OUT : K.GOLD2)); doc.rect(Mg, by + 6, 2.5, 21, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(6.6); doc.setTextColor(...K.MUTED); doc.text(k, Mg + 9, by + 11, { charSpace: .4 });
      doc.setFontSize(10.5); doc.setTextColor(...(i < 2 ? K.OUT : K.INK)); doc.text(v, Mg + hw - 8, by + 24, { align: "right" });
      doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.setTextColor(...K.MUTED); doc.text(doc.splitTextToSize(sub, hw - 90)[0] || "", Mg + 9, by + 24);
    });
    { const cx = Mg + hw + 16, cw2 = W - Mg - cx, ch = 110, top = y;
      doc.setFillColor(...K.BAND); doc.setDrawColor(...K.LINE); doc.roundedRect(cx, top, cw2, ch, 6, 6, "FD");
      doc.setFont("helvetica", "bold"); doc.setFontSize(7.5); doc.setTextColor(...K.MUTED); doc.text("CÓMO SE MOVIÓ TU SALDO", cx + 10, top + 14, { charSpace: .5 });
      const px = cx + 12, pw = cw2 - 24 - 60, py = top + 26, ph = ch - 40;
      const vs = M.series.map((p) => p.v), flat = Math.max(...vs) === Math.min(...vs), lo = Math.min(...vs) - (flat ? 1 : 0), hi = Math.max(...vs) + (flat ? 1 : 0), span = hi - lo;
      const X2 = (t) => px + ((t - M.t0) / (M.t1 - M.t0 || 1)) * pw, Y2 = (v) => py + ph - ((v - lo) / span) * ph;
      doc.setDrawColor(...K.LINE); doc.setLineWidth(.5); doc.line(px, py + ph, px + pw, py + ph);
      const pts = []; M.series.forEach((p, i) => { if (i) pts.push([X2(p.t), Y2(M.series[i - 1].v)]); pts.push([X2(p.t), Y2(p.v)]); });
      doc.setDrawColor(...K.ACC); doc.setLineWidth(1.6); for (let i = 1; i < pts.length; i++) doc.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
      const e = pts[pts.length - 1]; doc.setFillColor(...K.GOLD2); doc.circle(e[0], e[1], 2.6, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(8); doc.setTextColor(...K.INK); doc.text(money(R.close), px + pw + 6, e[1] + 3);
      doc.setFont("helvetica", "normal"); doc.setFontSize(6.8); doc.setTextColor(...K.MUTED); if (!flat) { doc.text(money(hi), px + pw + 6, py + 4); doc.text(money(lo), px + pw + 6, py + ph); }
      const dd = (t) => new Date(t).toLocaleDateString("es-PE", { day: "numeric", month: "short" }).replace(".", "");
      doc.text(dd(M.t0), px, py + ph + 9); doc.text(dd(M.t1), px + pw, py + ph + 9, { align: "right" }); }
    y += 110 + 24;
    // de dónde vino / en qué se fue
    const colW = (W - 2 * Mg - 20) / 2;
    const catBlock = (x, title, rows, total, col) => {
      let yy = y;
      doc.setFillColor(...col); doc.rect(x, yy - 9, 3, 12, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); doc.setTextColor(...K.INK); doc.text(clean(title), x + 9, yy + 1);
      doc.setTextColor(...col); doc.text(money(total), x + colW, yy + 1, { align: "right" }); yy += 14;
      const show = rows.slice(0, 7), rest = rows.slice(7);
      if (rest.length) show.push({ cat: `Otras (${rest.length})`, v: rest.reduce((a, r) => a + r.v, 0), pct: rest.reduce((a, r) => a + r.pct, 0) });
      if (!show.length) { doc.setFont("helvetica", "italic"); doc.setFontSize(8.5); doc.setTextColor(...K.MUTED); doc.text("Nada en este periodo", x, yy + 8); return yy + 16; }
      for (const r of show) {
        doc.setFont("helvetica", "normal"); doc.setFontSize(8.6); doc.setTextColor(...K.INK); doc.text(doc.splitTextToSize(clean(r.cat), M.cmp && col === K.OUT ? colW - 175 : colW - 120)[0] || "", x, yy + 8);
        doc.setFont("helvetica", "bold"); doc.text(money(r.v), x + colW, yy + 8, { align: "right" });
        doc.setFont("helvetica", "normal"); doc.setTextColor(...K.MUTED); doc.text(Math.round(r.pct * 100) + "%", x + colW - 78, yy + 8, { align: "right" });
        if (M.cmp && col === K.OUT && !/^Otras \(/.test(r.cat)) { const ct = M.cmpTxt(r.v, M.cmp.cats[r.cat] || 0, 1); doc.setFont("helvetica", "bold"); doc.setFontSize(7.2); doc.setTextColor(...(ct === "nuevo" || /^\+/.test(ct) ? K.OUT : K.IN)); doc.text(`${ct} vs ${M.cmp.corto}`, x + colW - 108, yy + 8, { align: "right" }); }
        doc.setFillColor(...K.LINE); doc.roundedRect(x, yy + 11.5, colW, 3, 1.5, 1.5, "F");
        doc.setFillColor(...col); doc.roundedRect(x, yy + 11.5, Math.max(3, colW * Math.min(1, r.pct)), 3, 1.5, 1.5, "F");
        yy += 21;
      }
      return yy;
    };
    const y1 = catBlock(Mg, "¿De dónde vino? · Ingresos", M.inRows, R.inn, K.IN), y2 = catBlock(Mg + colW + 20, "¿En qué se fue? · Gastos", M.outRows, R.out, K.OUT);
    y = Math.max(y1, y2) + 18;
    // detalle: la línea de tiempo con su saldo
    if (y > H - 140) { doc.addPage(); y = 50; }
    doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); doc.setTextColor(...K.INK); doc.text("DETALLE DE MOVIMIENTOS", Mg, y, { charSpace: .8 });
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...K.MUTED); doc.text("Cada ingreso y gasto con el saldo que dejó", W - Mg, y, { align: "right" });
    const yy = !R.per.month;
    const fdate = (d) => d.toLocaleDateString("es-PE", { day: "2-digit", month: "2-digit", ...(yy ? { year: "2-digit" } : {}) }) + "\n" + d.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false });
    const body = [[{ content: "Saldo al inicio", colSpan: 4, styles: { fontStyle: "bold", textColor: K.MUTED } }, { content: money(R.open), styles: { fontStyle: "bold" } }]], ref = [null];
    const hhmm = (d) => d.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false });
    for (const dd of M.days) {
      body.push([{ content: clean(M.dayTxt(dd.d, yy) + `   ·   ${dd.inn ? "entró " + fmt(dd.inn, R.cur) : ""}${dd.inn && dd.out ? " · " : ""}${dd.out ? "salió " + fmt(dd.out, R.cur) : ""}`), colSpan: 5, styles: { fillColor: [228, 241, 232], textColor: K.ACC, fontStyle: "bold", fontSize: 7.8, cellPadding: { top: 4, bottom: 4, left: 6, right: 6 } } }]); ref.push(null);
      for (const r of dd.rows) { ref.push(r); body.push([hhmm(r.fecha), clean(r.desc) + "\n" + clean([M.label(r), r.cat !== "Transferencia" && r.cat !== M.label(r) ? r.cat : "", r.nota].filter(Boolean).join(" · ")), r.entra ? "+" + money(r.entra) : "", r.sale ? "-" + money(r.sale) : "", money(r.saldo)]); }
    }
    if (!R.rows.length) body.push([{ content: "Sin movimientos en este periodo.", colSpan: 5, styles: { fontStyle: "italic", textColor: K.MUTED, halign: "center" } }]);
    doc.autoTable({ startY: y + 8, theme: "plain", margin: { left: Mg, right: Mg, top: 44, bottom: 46 },
      head: [["Fecha", "Descripción", "Entra", "Sale", "Saldo"]], body, rowPageBreak: "avoid",
      foot: [[{ content: "Totales del periodo", colSpan: 2 }, "+" + money(M.entra), "-" + money(M.sale), money(R.close)]],
      showFoot: "lastPage",
      styles: { font: "helvetica", fontSize: 8.8, textColor: K.INK, cellPadding: { top: 5, bottom: 5, left: 6, right: 6 }, lineColor: K.LINE, lineWidth: { bottom: .5 }, valign: "middle" },
      headStyles: { fillColor: K.DEEP, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8.3, lineColor: K.GOLD, lineWidth: { bottom: 1.2 } },
      footStyles: { fillColor: K.GREEN, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 9, lineColor: K.GOLD, lineWidth: { top: 1.2 } },
      alternateRowStyles: { fillColor: K.BAND },
      columnStyles: { 0: { cellWidth: 40, textColor: K.MUTED, fontSize: 7.8 }, 2: { cellWidth: 78, halign: "right", fontStyle: "bold", textColor: K.IN }, 3: { cellWidth: 78, halign: "right", fontStyle: "bold", textColor: K.OUT }, 4: { cellWidth: 84, halign: "right", fontStyle: "bold" } },
      didParseCell: (d) => {
        if (d.column.index >= 2) d.cell.styles.halign = "right";
        if (d.section === "foot") { if (d.column.index === 4) d.cell.styles.textColor = K.GOLD; else if (d.column.index === 2) d.cell.styles.textColor = [170, 235, 190]; else if (d.column.index === 3) d.cell.styles.textColor = [255, 190, 190]; }
        if (d.section === "body") { const r = ref[d.row.index]; if (r && /^Transferencia/.test(r.tipo) && (d.column.index === 2 || d.column.index === 3)) d.cell.styles.textColor = K.TR; }
      },
      willDrawCell: (d) => { if (d.section === "body" && d.column.index === 1 && ref[d.row.index] && d.cell.text.length > 1) { d.cell._t = d.cell.text; d.cell.text = []; } },
      didDrawCell: (d) => {
        // second line of the description in grey and smaller
        if (d.cell._t) {
          const t = d.cell._t, pad = 6, lh = d.cell.styles.fontSize * 1.15;
          const top = d.cell.y + (d.cell.height - lh * t.length) / 2 + lh * .8;
          doc.setFont("helvetica", "bold"); doc.setFontSize(8.8); doc.setTextColor(...K.INK); doc.text(t.slice(0, t.length - 1), d.cell.x + pad, top);
          doc.setFont("helvetica", "normal"); doc.setFontSize(7.6); doc.setTextColor(...K.MUTED); doc.text(t[t.length - 1], d.cell.x + pad, top + lh * (t.length - 1));
        }
      } });
    const pages = doc.getNumberOfPages();
    for (let i = 1; i <= pages; i++) {
      doc.setPage(i);
      if (i > 1) { doc.setFillColor(...K.GREEN); doc.rect(0, 0, W, 28, "F"); doc.setFillColor(...K.GOLD); doc.rect(0, 28, W, 1.5, "F"); doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(255, 255, 255); doc.text(clean(`CAJA · ${R.cuenta}`), Mg, 18); doc.setFont("helvetica", "normal"); doc.setTextColor(200, 225, 208); doc.text(clean(R.per.label), W - Mg, 18, { align: "right" }); }
      doc.setDrawColor(...K.LINE); doc.setLineWidth(.7); doc.line(Mg, H - 34, W - Mg, H - 34);
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.8); doc.setTextColor(...K.MUTED);
      doc.text(clean(`CAJA · ${R.cuenta} · Generado el ${fechaLarga(now)}`), Mg, H - 22);
      doc.text(`Página ${i} de ${pages}`, W - Mg, H - 22, { align: "right" });
    }
    return doc.output("blob");
  }

  const files = {};
  const slugify = (s) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "cuenta";
  // imagen (PNG 1080 px, páginas ≤1920 px para WhatsApp): cuadre, categorías y la línea de tiempo con saldo
  async function buildImg(R) {
    try { if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}
    const Md = repModel(R), logoSrc = await logoData();
    const logo = logoSrc ? await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = logoSrc; }) : null;
    const F = '"DM Sans", Inter, "Segoe UI", Roboto, system-ui, sans-serif', FN = 'Anton, "Arial Narrow", "DM Sans", sans-serif', W = 1080, P = 48, X = REP;
    const PAGE = 1920, HEAD = 190, ROW = 96, TH = 54, FOOT = 84, NEXT = 100 + 30 + TH, MAXP = 15;
    const tr = R.trIn || R.trOut;
    const catsShown = (rows) => { const s = rows.slice(0, 4), rest = rows.slice(4); if (rest.length) s.push({ cat: `Otras (${rest.length})`, v: rest.reduce((a, r) => a + r.v, 0), pct: rest.reduce((a, r) => a + r.pct, 0) }); return s; };
    const inC = catsShown(Md.inRows), outC = catsShown(Md.outRows), catH = 92 + Math.max(inC.length, outC.length, 1) * 58;
    const HLH = 128, CHH = 230, DAYH = 60;
    const CMPH = Md.cmp ? 36 : 0;
    const FIRST = HEAD + 6 + 40 + 22 + 150 + 44 + 40 + CMPH + (HLH + 34) + (CHH + 44) + catH + 40 + 22 + TH;
    // pages: start row, each day with its rows, totals row; a short tail stays on the page before (no near-empty last image)
    const items = [{ k: "open" }]; for (const d of Md.days) { items.push({ k: "day", d }); for (const r of d.rows) items.push({ k: "r", r }); } items.push({ k: "tot" });
    const ih = (it) => (it.k === "day" ? DAYH : ROW);
    const pages = []; let cur = { items: [], h: FIRST + 5 }, more = 0, curDay = null;
    for (let i = 0; i < items.length; i++) {
      const it = items[i]; if (it.k === "day") curDay = it.d; const need = ih(it) + (it.k === "day" ? ROW : 0), rest = items.slice(i).reduce((a, x) => a + ih(x), 0);
      if (PAGE - FOOT - cur.h < need && !(rest <= 2.3 * ROW && cur.h + rest <= PAGE + 2.5 * ROW)) {
        if (pages.length >= MAXP - 1) { more = items.slice(i).filter((x) => x.k === "r").length; break; }
        pages.push(cur); cur = { items: [], h: NEXT + 5 };
        if (it.k === "r" && curDay) { cur.items.push({ k: "day", d: curDay, cont: true }); cur.h += DAYH; }
      }
      cur.items.push(it); cur.h += ih(it);
    }
    if (more > 0) { cur.items.push({ k: "tot" }); cur.h += ROW; }
    pages.push(cur);
    const N = pages.length, yy = !R.per.month;
    const fdate = (d) => d.toLocaleDateString("es-PE", { weekday: "short", day: "2-digit", month: "short", ...(yy ? { year: "2-digit" } : {}) }).replace(/\./g, "") + " · " + d.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false });
    const out = [];
    for (let pi = 0; pi < N; pi++) {
      const pg = pages[pi], last = pi === N - 1;
      const H = pg.h + (last && more ? 60 : 0) + FOOT;
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const g = cv.getContext("2d");
      const font = (w, px, fam) => (g.font = `${w} ${px}px ${fam || F}`);
      const fit = (t, max) => { t = String(t || ""); if (g.measureText(t).width <= max) return t; while (t.length > 1 && g.measureText(t + "…").width > max) t = t.slice(0, -1); return t.trimEnd() + "…"; };
      const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
      const fitFont = (txt, w, px, min, fam, wt) => { font(wt || 800, px, fam); while (g.measureText(txt).width > w && px > min) font(wt || 800, --px, fam); };
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); g.textBaseline = "alphabetic";
      const perTxt = R.per.from === 0 ? "Todo el historial" : R.per.label;
      let y;
      if (pi === 0) {
        const hg = g.createLinearGradient(0, 0, W, HEAD); hg.addColorStop(0, X.GREEN); hg.addColorStop(1, X.DARK);
        g.fillStyle = hg; g.fillRect(0, 0, W, HEAD); g.fillStyle = X.GOLD; g.fillRect(0, HEAD, W, 6);
        let lx = P;
        if (logo) { g.save(); rr(P, 46, 98, 98, 22); g.clip(); g.drawImage(logo, P, 46, 98, 98); g.restore(); lx = P + 118; }
        g.textAlign = "left"; font(800, 46); g.fillStyle = "#fff"; g.fillText("CAJA", lx, 96);
        font(700, 19); g.fillStyle = X.GOLD; g.fillText("ESTADO DE CUENTA", lx, 128);
        g.textAlign = "right"; font(800, 38); g.fillStyle = "#fff"; g.fillText(fit(R.cuenta, 500), W - P, 92);
        font(500, 23); g.fillStyle = "#c8e1d0"; g.fillText(fit(perTxt + (N > 1 ? ` · 1 de ${N}` : ""), 500), W - P, 128);
        y = HEAD + 6 + 40;
        g.textAlign = "left"; font(800, 21); g.fillStyle = X.MUTED; g.fillText("CUADRE DEL PERIODO", P, y);
        y += 22;
        const bx = [["SALDO AL INICIO", fmt(R.open, R.cur), X.INK, null], ["INGRESOS", fmt(R.inn, R.cur), X.IN, "+"], ["GASTOS", fmt(R.out, R.cur), X.OUT, "−"]];
        if (tr) bx.push(["TRANSFER.", fmt(Math.abs(R.trIn - R.trOut), R.cur), X.TR, R.trIn - R.trOut < 0 ? "−" : "+"]);
        bx.push(["SALDO FINAL", fmt(R.close, R.cur), X.GOLD, "="]);
        const gp = 26, bw = (W - 2 * P - gp * (bx.length - 1)) / bx.length, bh = 150;
        bx.forEach(([k, v, col, op], i) => {
          const x = P + i * (bw + gp), fin = i === bx.length - 1;
          if (op) { g.textAlign = "center"; font(800, 34); g.fillStyle = X.GOLD2; g.fillText(op, x - gp / 2, y + bh / 2 + 12); }
          rr(x, y, bw, bh, 22); if (fin) { const fg = g.createLinearGradient(x, y, x, y + bh); fg.addColorStop(0, X.GREEN); fg.addColorStop(1, X.DEEP); g.fillStyle = fg; } else g.fillStyle = X.BAND; g.fill();
          g.strokeStyle = fin ? X.GOLD : X.LINE; g.lineWidth = fin ? 3 : 2; g.stroke();
          g.textAlign = "left"; fitFont(k, bw - 30, 17, 12, F, 800); g.fillStyle = fin ? "#c8e1d0" : X.MUTED; g.fillText(k, x + 16, y + 40);
          const [sym, ...rest] = v.split(" "); const n = rest.join(" ");
          fitFont(n, bw - 32, 52, 22, FN, 400); const nh = parseInt(g.font, 10);
          g.fillStyle = col; g.fillText(n, x + 16, y + 118);
          font(700, Math.max(14, Math.round(nh * .42))); g.fillText(sym, x + 16, y + 118 - nh - 4);
        });
        y += bh + 44;
        font(600, 22); g.textAlign = "left"; g.fillStyle = Md.ok ? X.IN : X.OUT;
        g.fillText(fit(`${Md.ok ? "✓ Cuadra" : "No cuadra"}: ${fmt(R.open, R.cur)} + ${fmt(Md.entra, R.cur)} − ${fmt(Md.sale, R.cur)} = ${fmt(R.close, R.cur)}`, W - 2 * P), P, y);
        y += 34;
        if (Md.cmp) {
          const c = Md.cmp, dOut = R.out - c.out; font(600, 21); g.textAlign = "left"; g.fillStyle = X.MUTED;
          const parts = [[`Frente a ${c.mes}: `, X.MUTED], [Math.abs(dOut) < 0.005 ? "gastaste lo mismo" : `gastaste ${fmt(Math.abs(dOut), R.cur)} ${dOut > 0 ? "más" : "menos"} (${Md.cmpTxt(R.out, c.out)})`, dOut > 0 ? X.OUT : X.IN], [`  ·  ingresos ${Md.cmpTxt(R.inn, c.inn)}`, R.inn >= c.inn ? X.IN : X.OUT]];
          let xx = P; for (const [t, col] of parts) { g.fillStyle = col; g.fillText(t, xx, y - 4); xx += g.measureText(t).width; }
          y += CMPH;
        }
        // destacados
        { const cw3 = (W - 2 * P - 40) / 3;
          const hl = [["GASTO MÁS GRANDE", R.biggest ? fmt(R.biggest.sale, R.cur) : "—", R.biggest ? R.biggest.desc : "Sin gastos", X.OUT], ["DÍA DE MÁS GASTO", Md.topDay ? fmt(Md.topDay.v, R.cur) : "—", Md.topDay ? Md.dayTxt(Md.topDay.d) : "Sin gastos", X.OUT], ["PROMEDIO POR DÍA", fmt(R.avgDay, R.cur), `${Md.days.length} día${Md.days.length === 1 ? "" : "s"} con movimientos`, X.INK]];
          hl.forEach(([k, v, sub, col], i) => {
            const x = P + i * (cw3 + 20);
            rr(x, y, cw3, HLH, 20); g.fillStyle = "#fff"; g.fill(); g.strokeStyle = X.LINE; g.lineWidth = 2; g.stroke();
            g.fillStyle = i < 2 ? X.OUT : X.GOLD2; rr(x, y + 22, 6, HLH - 44, 3); g.fill();
            g.textAlign = "left"; fitFont(k, cw3 - 40, 16, 12, F, 800); g.fillStyle = X.MUTED; g.fillText(k, x + 22, y + 34);
            fitFont(v, cw3 - 40, 40, 20, FN, 400); g.fillStyle = col; g.fillText(v, x + 22, y + 82);
            font(500, 17); g.fillStyle = X.MUTED; g.fillText(fit(sub, cw3 - 40), x + 22, y + 110);
          });
          y += HLH + 34; }
        // cómo se movió el saldo
        { g.textAlign = "left"; font(800, 21); g.fillStyle = X.MUTED; g.fillText("CÓMO SE MOVIÓ TU SALDO", P, y); y += 16;
          const bx0 = P, bw0 = W - 2 * P, bh0 = CHH - 16; rr(bx0, y, bw0, bh0, 22); g.fillStyle = X.BAND; g.fill(); g.strokeStyle = X.LINE; g.lineWidth = 2; g.stroke();
          const px = bx0 + 26, pw = bw0 - 52 - 170, py = y + 26, ph = bh0 - 70;
          const vs = Md.series.map((p) => p.v), flat = Math.max(...vs) === Math.min(...vs), lo = Math.min(...vs) - (flat ? 1 : 0), hi = Math.max(...vs) + (flat ? 1 : 0), span = hi - lo;
          const X2 = (t) => px + ((t - Md.t0) / (Md.t1 - Md.t0 || 1)) * pw, Y2 = (v) => py + ph - ((v - lo) / span) * ph;
          const pts = []; Md.series.forEach((p, i) => { if (i) pts.push([X2(p.t), Y2(Md.series[i - 1].v)]); pts.push([X2(p.t), Y2(p.v)]); });
          g.strokeStyle = X.LINE; g.lineWidth = 2; if (!flat) for (const v of [hi, lo]) { g.beginPath(); g.moveTo(px, Y2(v)); g.lineTo(px + pw, Y2(v)); g.setLineDash([6, 8]); g.stroke(); g.setLineDash([]); }
          const ag = g.createLinearGradient(0, py, 0, py + ph); ag.addColorStop(0, "rgba(23,128,59,.30)"); ag.addColorStop(1, "rgba(23,128,59,0)");
          g.beginPath(); g.moveTo(pts[0][0], py + ph); pts.forEach(([x, yv]) => g.lineTo(x, yv)); g.lineTo(pts[pts.length - 1][0], py + ph); g.closePath(); g.fillStyle = ag; g.fill();
          g.beginPath(); pts.forEach(([x, yv], i) => (i ? g.lineTo(x, yv) : g.moveTo(x, yv))); g.strokeStyle = X.ACC; g.lineWidth = 5; g.lineJoin = "round"; g.stroke();
          const e = pts[pts.length - 1]; g.beginPath(); g.arc(e[0], e[1], 10, 0, 7); g.fillStyle = X.GOLD; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 4; g.stroke();
          g.textAlign = "left"; font(400, 30, FN); g.fillStyle = X.INK; g.fillText(fmt(R.close, R.cur), px + pw + 22, Math.min(py + ph, Math.max(py + 24, e[1] + 10)));
          font(500, 17); g.fillStyle = X.MUTED; if (!flat) { g.fillText("máx " + fmt(hi, R.cur), px + pw + 22, py + 8); g.fillText("mín " + fmt(lo, R.cur), px + pw + 22, py + ph + 4); } else g.fillText("sin cambios", px + pw + 22, py + ph / 2 + 44);
          const dd = (t) => new Date(t).toLocaleDateString("es-PE", { day: "numeric", month: "short" }).replace(".", "");
          g.fillText(dd(Md.t0), px, py + ph + 32); g.textAlign = "right"; g.fillText(dd(Md.t1), px + pw, py + ph + 32);
          y += bh0 + 44; }
        // categorías lado a lado
        const cw = (W - 2 * P - 30) / 2;
        const block = (x, title, rows, total, col) => {
          let yy2 = y; rr(x, yy2, cw, catH, 22); g.fillStyle = X.BAND; g.fill(); g.strokeStyle = X.LINE; g.lineWidth = 2; g.stroke();
          g.fillStyle = col; rr(x + 20, yy2 + 28, 7, 30, 3); g.fill();
          g.textAlign = "left"; font(800, 25); g.fillStyle = X.INK; g.fillText(title, x + 38, yy2 + 53);
          g.textAlign = "right"; font(800, 25); g.fillStyle = col; g.fillText(fit(fmt(total, R.cur), 190), x + cw - 20, yy2 + 53);
          yy2 += 92;
          if (!rows.length) { g.textAlign = "left"; font(500, 21); g.fillStyle = X.MUTED; g.fillText("Nada en este periodo", x + 20, yy2 + 20); return; }
          for (const r of rows) {
            g.textAlign = "left"; font(600, 21); g.fillStyle = X.INK; g.fillText(fit(r.cat, Md.cmp && col === X.OUT ? cw - 290 : cw - 220), x + 20, yy2 + 14);
            g.textAlign = "right"; font(800, 21); g.fillText(fmt(r.v, R.cur), x + cw - 20, yy2 + 14);
            font(500, 18); g.fillStyle = X.MUTED; const pt = Math.round(r.pct * 100) + "%"; g.fillText(pt, x + cw - 150, yy2 + 14);
            if (Md.cmp && col === X.OUT && !/^Otras \(/.test(r.cat)) { const ct = Md.cmpTxt(r.v, Md.cmp.cats[r.cat] || 0); font(600, 21); const cx2 = x + 20 + g.measureText(fit(r.cat, cw - 290)).width + 10; font(700, 16); g.fillStyle = ct === "nuevo" || /^▲/.test(ct) ? X.OUT : X.IN; g.textAlign = "left"; g.fillText(ct, cx2, yy2 + 14); g.textAlign = "right"; }
            rr(x + 20, yy2 + 26, cw - 40, 10, 5); g.fillStyle = X.LINE; g.fill();
            rr(x + 20, yy2 + 26, Math.max(10, (cw - 40) * Math.min(1, r.pct)), 10, 5); g.fillStyle = col; g.fill();
            yy2 += 58;
          }
        };
        block(P, "¿De dónde vino?", inC, R.inn, X.IN); block(P + cw + 30, "¿En qué se fue?", outC, R.out, X.OUT);
        y += catH + 40;
        g.textAlign = "left"; font(800, 21); g.fillStyle = X.MUTED; g.fillText("DETALLE DE MOVIMIENTOS", P, y);
        g.textAlign = "right"; font(500, 19); g.fillText("cada uno con el saldo que dejó", W - P, y);
        y = FIRST;
      } else {
        g.fillStyle = X.GREEN; g.fillRect(0, 0, W, 96); g.fillStyle = X.GOLD; g.fillRect(0, 96, W, 4);
        let lx = P;
        if (logo) { g.save(); rr(P, 20, 56, 56, 14); g.clip(); g.drawImage(logo, P, 20, 56, 56); g.restore(); lx = P + 72; }
        g.textAlign = "left"; font(800, 30); g.fillStyle = "#fff"; g.fillText(fit(`CAJA · ${R.cuenta}`, 560), lx, 59);
        g.textAlign = "right"; font(500, 23); g.fillStyle = "#c8e1d0"; g.fillText(`${perTxt} · ${pi + 1} de ${N}`, W - P, 58);
        y = NEXT;
      }
      // encabezado de la tabla
      rr(P, y - TH + 4, W - 2 * P, TH, 14); g.fillStyle = X.DEEP; g.fill(); g.fillStyle = X.GOLD; g.fillRect(P, y + 2, W - 2 * P, 3);
      font(700, 20); g.fillStyle = "#fff"; g.textAlign = "left"; g.fillText("Movimiento", P + 22, y - 14); g.textAlign = "right"; g.fillText("Monto  ·  Saldo", W - P - 22, y - 14);
      y += 5;
      pg.items.forEach((it, i) => {
        if (it.k === "day") {
          const d = it.d; g.fillStyle = "#e6f2e9"; g.fillRect(P, y, W - 2 * P, DAYH); g.fillStyle = X.GOLD; g.fillRect(P, y + DAYH - 3, W - 2 * P, 3);
          g.textAlign = "left"; font(800, 22); g.fillStyle = X.ACC; g.fillText(Md.dayTxt(d.d, yy) + (it.cont ? " · continúa" : ""), P + 22, y + 38);
          g.textAlign = "right"; font(600, 19); g.fillStyle = X.MUTED;
          if (!it.cont) g.fillText([d.inn ? "entró " + fmt(d.inn, R.cur) : "", d.out ? "salió " + fmt(d.out, R.cur) : ""].filter(Boolean).join("  ·  "), W - P - 22, y + 38);
          y += DAYH; return;
        }
        if (it.k === "open" || it.k === "tot") {
          const tot = it.k === "tot";
          if (tot) { g.fillStyle = X.GREEN; g.fillRect(P, y, W - 2 * P, ROW); g.fillStyle = X.GOLD; g.fillRect(P, y, W - 2 * P, 3); }
          else { g.fillStyle = X.BAND; g.fillRect(P, y, W - 2 * P, ROW); }
          g.textAlign = "left"; font(800, 26); g.fillStyle = tot ? "#fff" : X.MUTED; g.fillText(tot ? "Saldo final" : "Saldo al inicio", P + 22, y + 44);
          font(500, 19); g.fillStyle = tot ? "#c8e1d0" : X.MUTED; g.fillText(tot ? `Entró ${fmt(Md.entra, R.cur)} · salió ${fmt(Md.sale, R.cur)}` : "antes del primer movimiento", P + 22, y + 74);
          g.textAlign = "right"; font(400, 40, FN); g.fillStyle = tot ? X.GOLD : X.INK; g.fillText(fmt(tot ? R.close : R.open, R.cur), W - P - 22, y + 62);
        } else {
          const r = it.r, isIn = r.tipo === "Ingreso", isOut = r.tipo === "Gasto", col = isIn ? X.IN : isOut ? X.OUT : X.TR;
          if (i % 2 === 0) { g.fillStyle = "#fafcfa"; g.fillRect(P, y, W - 2 * P, ROW); }
          g.fillStyle = X.LINE; g.fillRect(P, y + ROW - 2, W - 2 * P, 2);
          g.fillStyle = col; rr(P + 18, y + 22, 52, 52, 16); g.globalAlpha = .12; g.fill(); g.globalAlpha = 1;
          g.textAlign = "center"; font(800, 30); g.fillStyle = col; g.fillText(isIn ? "↓" : isOut ? "↑" : "⇄", P + 44, y + 59);
          const amt = (r.entra ? "+" : "−") + fmt(r.entra || r.sale, R.cur);
          g.textAlign = "right"; font(400, 34, FN); const aw = g.measureText(amt).width; g.fillStyle = col; g.fillText(amt, W - P - 22, y + 48);
          font(600, 19); g.fillStyle = X.MUTED; g.fillText("Saldo " + fmt(r.saldo, R.cur), W - P - 22, y + 78);
          const tx = P + 88, tw = W - P - 22 - Math.max(aw, 200) - 24 - tx;
          g.textAlign = "left"; font(700, 26); g.fillStyle = X.INK; g.fillText(fit(r.desc, tw), tx, y + 44);
          font(500, 19); g.fillStyle = X.MUTED; g.fillText(fit(`${r.fecha.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false })} · ${(r.tipo === "Ingreso" || r.tipo === "Gasto") && !/^(ingreso|otros)$/i.test(r.cat) ? r.cat : Md.label(r)}${r.nota ? " · " + r.nota : ""}`, tw), tx, y + 76);
        }
        y += ROW;
      });
      if (last && more) { y += 46; g.textAlign = "left"; font(500, 22); g.fillStyle = X.MUTED; g.fillText(`… y ${more} movimientos más. Para verlos todos, descarga el PDF o el Excel.`, P + 18, y); }
      g.fillStyle = X.LINE; g.fillRect(P, H - 64, W - 2 * P, 2);
      g.textAlign = "left"; font(500, 19); g.fillStyle = X.MUTED; g.fillText(`CAJA · ${R.cuenta} · Generado el ${fechaLarga(new Date())}`, P, H - 28);
      if (N > 1) { g.textAlign = "right"; g.fillText(`Imagen ${pi + 1} de ${N}`, W - P, H - 28); }
      out.push(await new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("No pude crear la imagen"))), "image/png")));
    }
    return out;
  }
  async function exportar(kind, low, accIds) {
    if (!cuentas.length) return say("Primero crea una cuenta para poder exportar.");
    const per = parsePeriod(low);
    let ids = accIds && accIds.length ? accIds : /(todas|cada cuenta|todas las cuentas|general|por separado|consolidado|todo junto)/.test(low) ? cuentas.map((c) => c.id) : accountsIn(low);
    if (!ids.length) ids = [sel !== "all" && acc(sel) ? sel : cuentas[0].id];
    const label = kind === "pdf" ? "PDF" : kind === "img" ? "Imagen" : "Excel", ext = kind === "pdf" ? "pdf" : kind === "img" ? "png" : "xlsx";
    say(`Preparando ${ids.length > 1 ? `${kind === "img" ? "una imagen" : "un " + label} por cada cuenta (${ids.length})` : `${kind === "img" ? "la imagen" : "el " + label} de ${esc(accName(ids[0]))}`} · ${esc(per.label.toLowerCase())}…`);
    const made = [];
    for (const id of ids) {
      const Rr = reportData(per, id);
      const out = kind === "pdf" ? await buildPdf(Rr) : kind === "img" ? await buildImg(Rr) : await buildExcel(Rr);
      const blobs = Array.isArray(out) ? out : [out], blob = blobs[0];
      const base = `CAJA-${slugify(Rr.cuenta)}-${per.slug}`, name = `${base}.${ext}`;
      const names = blobs.length > 1 ? blobs.map((_, i) => `${base}-${i + 1}-de-${blobs.length}.${ext}`) : [name];
      const key = "f" + Date.now() + Math.random().toString(36).slice(2, 6);
      files[key] = { name: names[0], blob, blobs, names }; made.push({ key, R: Rr, name: blobs.length > 1 ? `${blobs.length} imágenes` : name });
    }
    ephemeral.pop();
    lss("caja-exported", "1");
    const icon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>`;
    const canImgShare = kind === "img" && (() => { try { return !window.claude && navigator.canShare && navigator.canShare({ files: [new File(["x"], "a.png", { type: "image/png" })] }); } catch (e) { return false; } })();
    say(`<div class="tk"><span class="tk-title">${kind === "img" ? `Imagen${made.length > 1 ? "es" : ""} lista${made.length > 1 ? "s" : ""}` : `${label}${made.length > 1 ? "s" : ""} listo${made.length > 1 ? "s" : ""}`} · ${esc(per.label)}</span>` +
      made.map(({ key, R: Rr, name }) => `<div class="ex-acc"><div class="tk-foot"><span>${accTag(Rr.id)}</span><b>${Rr.rows.length} mov.</b></div>` +
        `<div class="tk-foot"><span>Ingresos</span><b class="in">${esc(fmt(Rr.inn, Rr.cur))}</b></div><div class="tk-foot"><span>Gastos</span><b class="out">${esc(fmt(-Rr.out, Rr.cur))}</b></div><div class="tk-foot"><span>Saldo final</span><b>${esc(fmt(Rr.close, Rr.cur))}</b></div>` +
        (kind === "img" ? `<div class="ex-imgs${files[key].blobs.length > 1 ? " multi" : ""}">${files[key].blobs.map((bl, i) => `<img class="ex-img" alt="Estado de cuenta de ${esc(Rr.cuenta)}${files[key].blobs.length > 1 ? ` (${i + 1} de ${files[key].blobs.length})` : ""}" src="${URL.createObjectURL(bl)}" data-share="${key}">`).join("")}</div>` +
          (files[key].blobs.length > 1 ? `<div class="tk-sub">Son muchos movimientos: van en ${files[key].blobs.length} imágenes para que se lean bien en WhatsApp. Se comparten juntas.</div>` : "") +
          (canImgShare ? `<button class="dl" type="button" data-share="${key}">${svgI("share", 2)}Compartir ${files[key].blobs.length > 1 ? `las ${files[key].blobs.length} imágenes` : "imagen"} (WhatsApp, galería…)</button>` : "") : "") +
        `<button class="dl${canImgShare ? " sec" : ""}" type="button" data-dl="${key}">${icon}Descargar ${esc(name)}</button></div>`).join("") +
      `<div class="tk-sub">${kind === "pdf" ? "Cuadre del periodo (inicio + ingresos − gastos = final), de dónde vino y en qué se fue, y cada movimiento con el saldo que dejó." : kind === "img" ? "Lo mismo que el PDF en imagen: el cuadre, las categorías y cada movimiento con su saldo." : "Dos hojas: Resumen (cuadre y categorías) y Movimientos (cada uno con su saldo, con fórmulas)."} Cada cuenta va en su propio archivo, sin mezclar.</div></div>`);
  }
  async function shareFile(key) {
    const f = files[key]; if (!f) return;
    try {
      const list = (f.blobs || [f.blob]).map((b, i) => new File([b], (f.names || [f.name])[i], { type: b.type || "image/png" }));
      if (window.claude || !navigator.canShare || !navigator.canShare({ files: list })) return download(key);
      window.__cajaExt = Date.now();
      await navigator.share({ files: list, title: f.name });
    } catch (e) { if (!(e && e.name === "AbortError")) download(key); }
  }
  async function download(key) {
    const f = files[key];
    if (!f) return;
    let dl = null;
    try { dl = window.claude && window.claude.use ? await window.claude.use("downloads") : null; } catch (e) {}
    if (!dl && !window.claude) {
      (f.blobs || [f.blob]).forEach((b, i) => setTimeout(() => {
        const link = document.createElement("a"); link.href = URL.createObjectURL(b); link.download = (f.names || [f.name])[i];
        document.body.append(link); link.click(); setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 1500);
      }, i * 400));
      return;
    }
    if (!dl) { say("La descarga no está disponible en esta vista. Abre CAJA en claude.ai desde el navegador para guardar el archivo."); return; }
    try { await dl.save({ filename: f.name, data: f.blob }); }
    catch (e) {
      const c = e && e.code;
      if (c === "declined") return;
      say(c === "rate_limited" ? "Ya hay una descarga abierta. Espera un momento y vuelve a tocar el botón."
        : c === "host_unavailable" ? "Esta app no puede guardar archivos. Abre CAJA en el navegador o en una computadora."
        : `No pude guardar el archivo (${esc(c || "error")}).`);
    }
  }

  // ---------- icons ----------
  const ICONS = {
    voucher: '<path d="M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    gasto: '<path d="M7 17 17 7M9 7h8v8"/>',
    ingreso: '<path d="M17 7 7 17M15 17H7V9"/>',
    transferir: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
    cuentas: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10.5h18M7 15h4"/>',
    resumen: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
    reportes: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    metas: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6"/>',
    topes: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z"/><path d="M9 12h6"/>',
    recuentos: '<rect x="4" y="4" width="16" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="16" height="6.5" rx="1.6"/>',
    tc: '<path d="M12 3v18M16.5 7.5C15.9 6 14.1 5 12 5c-2.5 0-4.5 1.4-4.5 3.3 0 4.2 9 2.6 9 6.9 0 1.9-2 3.3-4.5 3.3-2.1 0-3.9-1.1-4.5-2.5"/>',
    nuevacuenta: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M12 9.5v6M9 12.5h6"/>',
    gcuentas: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M9 12.5h6"/>',
    nuevorecuento: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8.5v7M8.5 12h7"/>',
    nuevameta: '<circle cx="12" cy="12" r="8"/><path d="M12 8.5v7M8.5 12h7"/>',
    ayuda: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .9-1 1.6v.5M12 17h.01"/>',
    sincronizar: '<path d="M20 11a8 8 0 0 0-14.6-4.4M4 4v3.6h3.6M4 13a8 8 0 0 0 14.6 4.4M20 20v-3.6h-3.6"/>',
    estadisticas: '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5a8 8 0 0 1 5.5 5.5H15z"/>',
    fijos: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/>',
    buscar: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    minimo: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
    varias: '<path d="M8 6h12M8 12h12M8 18h12"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" stroke-width="2.6"/>',
    resumenwa: '<path d="M4 20.5 5.3 16A8.5 8.5 0 1 1 8 18.7z"/><path d="M9 10h6M9 13.5h4"/>',
    aprende: '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v4.5c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3V11M21.5 9v5"/>',
    logros: '<circle cx="12" cy="9" r="5.5"/><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7"/>',
    tour: '<circle cx="12" cy="12" r="8.5"/><path d="m10 8.5 5 3.5-5 3.5z"/>',
    tema: '<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="9.5" r="1.3"/><circle cx="14.5" cy="8.5" r="1.3"/><circle cx="16" cy="13" r="1.3"/><path d="M12 20.5c-1.5 0-2-1.4-1.2-2.5.9-1.2.2-2.5-1.3-2.5H8"/>',
    respaldo: '<path d="M12 3v11M7.5 9.5 12 14l4.5-4.5"/><path d="M4 15v3a2.5 2.5 0 0 0 2.5 2.5h11A2.5 2.5 0 0 0 20 18v-3"/>',
    deshacer: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="m3 3 18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    send: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    clip: '<path d="m20.5 11.5-8.2 8.2a5 5 0 0 1-7.1-7.1l8.6-8.6a3.4 3.4 0 0 1 4.8 4.8l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/>',
    camera: '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.4-2h4.8l1.4 2h1.7A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.4" r="3.4"/>',
    fotos: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m21 15.5-4.8-4.8L6 20.5"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
    dl: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>',
    trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
    left: '<path d="m15 5-7 7 7 7"/>',
    right: '<path d="m9 5 7 7-7 7"/>',
    apariencia: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
    instalar: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>',
  };
  const svgI = (k, w = 1.8) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
  const ACTIONS = {
    gasto: "Registrar gasto", ingreso: "Registrar ingreso", voucher: "Leer voucher", transferir: "Transferir", cuentas: "Cuentas",
    resumen: "Resumen", estadisticas: "Estadísticas", fijos: "Pagos fijos", buscar: "Buscar", respaldo: "Respaldo", mas: "Más", reportes: "PDF, Excel o imagen", topes: "Topes por categoría", recuentos: "Recuentos", fotos: "Enviar fotos", instalar: "Instalar app", apariencia: "Apariencia",
    avisos: "Avisos", tc: "Tipo de cambio", sincronizar: "Sincronizar equipos", nuevacuenta: "Nueva cuenta", gcuentas: "Cuentas", nuevorecuento: "Nuevo recuento", deshacer: "Deshacer el último", ayuda: "Ayuda", presupuesto: "Presupuesto del mes", deudas: "Me deben / Debo", pin: "Bloqueo con PIN",
    varias: "Varias a la vez", resumenwa: "Resumen por WhatsApp", minimo: "Aviso de saldo bajo",
  };

  // ---------- vouchers: read the text Tesseract found on a payment receipt ----------
  // Works on the usual Peruvian receipts: Yape, Plin, BCP, Interbank, BBVA, Scotiabank. Never guesses silently:
  // whatever it can't read stays empty and the review window asks for it.
  const V_MON = { ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5, jul: 6, ago: 7, set: 8, sep: 8, oct: 9, nov: 10, dic: 11 };
  function parseVoucher(raw) {
    const text = String(raw || "").replace(/\r/g, "");
    const lines = text.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
    const flat = " " + lines.join(" \n ") + " ";
    const low = flat.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const out = { monto: null, cur: null, fecha: null, op: "", quien: "", banco: "", tipo: null, conf: 0 };

    // which app or bank
    const BANKS = [["Yape", /\byap(e|ea|easte|earon|eo)\b|yapeaste|yapearon/], ["Plin", /\bplin(easte|earon)?\b/], ["Interbank", /interbank/], ["BBVA", /\bbbva\b|continental/], ["Scotiabank", /scotia/], ["BCP", /\bbcp\b|banco de credito|viabcp/]];
    for (const [n, rx] of BANKS) if (rx.test(low)) { out.banco = n; break; }

    // sent or received
    if (/\b[tfl1]e yap\w{1,3}ron|te yapearon|te plinearon|recibiste|has recibido|te (enviaron|transfirieron|pagaron)|abono recibido|dinero recibido|deposito recibido|recibido de/.test(low)) out.tipo = "in";
    else if (/yapeaste|plineaste|pagaste|enviaste|transferiste|pago (exitoso|realizado)|constancia de (pago|transferencia)|operacion exitosa|transferencia (exitosa|realizada)|enviado a|pagado a|compra|pago de (servicio|recibo|tarjeta|luz|agua)|total pagado|envio de dinero/.test(low)) out.tipo = "out";

    // amount: prefer one with a currency mark; on "monto/importe/total" lines first; ignore commissions
    const amt = (s) => {
      let v = s.replace(/\s/g, "").replace(/[oO]/g, "0");
      if (/^\d{1,3}([.,]\d{3})+[.,]\d{2}$/.test(v)) return numDe(v);
      if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(v)) v = v.replace(/,/g, "");
      else if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(v)) v = v.replace(/\./g, "").replace(",", ".");
      else v = v.replace(",", ".");
      const n = parseFloat(v); return n > 0 && n < 1e7 ? Math.round(n * 100) / 100 : null;
    };
    const cands = [];
    const CUR_RX = /(us\s?\$|usd|\$|s\s?[\/|Il!]\s?\.?|(?<![a-z])s[\]jJ)](?=\s*\d)|5\s?\/\s?\.?|pen\b|soles)\s*([0-9oO](?:[0-9oO.,\s]{0,12}[0-9oO])?)(?![0-9])/gi;
    lines.forEach((l, i) => {
      const ll = l.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      if (/comision|itf|cargo|saldo disponible|saldo:/.test(ll)) return;
      let m; CUR_RX.lastIndex = 0;
      while ((m = CUR_RX.exec(l))) {
        const v = amt(m[2].replace(/\s+(?=\d{2}$)/, ".")); if (v == null) continue;
        const usd = /us|\$/i.test(m[1]) && !/s\s?[\/|Il!\]jJ)]/i.test(m[1]);
        let score = 2 + (/monto|importe|total|pagaste|enviaste|yapeaste|recibiste|transferido/.test(ll) ? 3 : 0) + (i < 6 ? 1 : 0);
        cands.push({ v, cur: usd ? "USD" : "PEN", score, i });
      }
    });
    if (!cands.length) lines.forEach((l, i) => {      // "Monto 45.50" without a currency mark
      const ll = l.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const m = ll.match(/(monto|importe|total)[^0-9]{0,12}([0-9][0-9.,]*[0-9])/);
      if (m) { const v = amt(m[2]); if (v != null) cands.push({ v, cur: null, score: 1, i }); }
    });
    if (!cands.length) lines.forEach((l, i) => {      // "S/" on one line and "45.50" on the next
      if (/^(s\s?[\/|Il!\]jJ)]\s?\.?|5\/|us\s?\$|\$)$/i.test(l) && /^[0-9][0-9.,\s]*$/.test(lines[i + 1] || "")) { const v = amt(lines[i + 1]); if (v != null) cands.push({ v, cur: /\$/.test(l) && !/s/i.test(l) ? "USD" : "PEN", score: 3, i: i + 1 }); }
    });
    if (!cands.length) lines.forEach((l, i) => {      // the big number alone, under "¡Yapeaste!", "Pago exitoso"…
      if (i > 12 || !/^\d{1,5}([.,]\d{2})$/.test(l.replace(/\s/g, ""))) return;
      const near = lines.slice(Math.max(0, i - 3), i).join(" ").toLowerCase();
      if (/yape|plin|exitos|pagaste|enviaste|recibiste|monto|importe/.test(near) && !/segur|codigo/.test(near)) { const v = amt(l); if (v != null) cands.push({ v, cur: null, score: 1, i }); }
    });
    if (!cands.length) lines.forEach((l, i) => {      // just "20" under the title (Plin/Yape show whole soles big)
      if (i > 12 || !/^\d{1,5}$/.test(l.replace(/\s/g, "")) || l.replace(/\s/g, "").length !== l.length) return;
      const near = lines.slice(Math.max(0, i - 3), i).join(" ").toLowerCase();
      if (/yape|plin|exitos|pagaste|enviaste|recibiste|listo|monto/.test(near) && !/segur|codigo|c[oó]d|operaci|celular/.test(near)) { const v = amt(l); if (v != null) cands.push({ v, cur: null, score: 0, i }); }
    });
    if (cands.length) { cands.sort((a, b) => b.score - a.score || a.i - b.i); out.monto = cands[0].v; out.cur = cands[0].cur; out.mscore = cands[0].score; out.conf++; }
    // every other amount printed on it (with cents or a currency mark), offered as one-tap fixes
    out.alts = []; out.candv = cands.map((c) => c.v);
    lines.forEach((l) => {
      const ll = l.toLowerCase();
      if (/operaci|codigo|c[oó]d\.|celular|dni|ruc|cci|cuenta|tarjeta|%|\d{1,2}:\d{2}|\d{1,2}\/\d{1,2}\//.test(ll)) return;
      for (const m of l.matchAll(/(?:^|[^\d.,])((?:s\/\.?|us\$|\$)\s?)?(\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d{1,6}[.,]\d{2})(?![\d])/gi)) { if (!m[1] && !/[.,]\d{2}$/.test(m[2])) continue; const v = amt(m[2]); if (v != null && v > 0) out.alts.push(v); }
    });
    if (!out.cur && /us\$|usd|dolares/.test(low)) out.cur = "USD";
    // Yape and Plin only move soles: a small "S/" printed above the amount is often read as "$"
    if ((out.banco === "Yape" || out.banco === "Plin") && !/us\$|usd|dolares/.test(low)) out.cur = out.monto != null ? "PEN" : out.cur;

    // shop receipts, invoices, card slips and utility bills have their own rules (the total, not the change)
    const bol = parseBoleta(lines);
    if (bol) { out.clase = bol.clase; out.tipo = "out"; out.banco = ""; if (bol.monto != null) { out.monto = bol.monto; out.mscore = 9; out.firme = bol.firme; out.duda = bol.duda; } else if (bol.clase === "boleta") { out.monto = null; } out.cur = bol.cur; out.conf++; }

    // operation number
    const opm = low.match(/(?:n(?:ro|ro\.|°|º|o|um|umero|\*)?\.?\s*(?:de\s*)?operacion|cod(?:igo)?\.?\s*(?:de\s*)?operacion|operacion\s*(?:n(?:ro|°|º|o|\*)?\.?)?|n(?:ro|°|º)?\.?\s*de\s*op\.?|id\s*de\s*(?:la\s*)?transaccion|codigo\s*de\s*transaccion)\s*[:#.]?\s*\n?\s*([0-9][0-9 ]{2,20}[0-9])/);
    if (bol && bol.op) out.op = bol.op; else if (opm) { out.op = opm[1].replace(/\s/g, ""); out.conf++; }
    // blurry photo: the "Nro. de operación" label can vanish, but the number stays alone on its line (never a phone)
    if (!out.op && !bol && out.monto != null) { const lone = lines.filter((l) => /^\d{6,12}$/.test(l) && !/^9\d{8}$/.test(l)); if (lone.length === 1) out.op = lone[0]; }

    // date and time: "17 dic. 2026 01:05 p. m.", "17/12/2026 13:05", "17 de diciembre de 2026, 1:05 pm"
    let d = null;
    const dm = low.match(/(?<![\d.,])(\d{1,2})\s*(?:de\s*)?(ene|feb|mar|abr|may|jun|jul|ago|set|sep|oct|nov|dic)(?:ero|rero|zo|il|o|io|osto|iembre|tiembre|ubre)?\b\.?[ \t]*(?:de[ \t]*|del[ \t]*)?,?[ \t]*(?:(\d{4}|\d{2})(?!\d))?/);
    const dn = low.match(/(?<![\d.,])(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4}|\d{2})(?![\d])/);
    const di = low.match(/(?<!\d)(20\d{2})[\/\-.](\d{1,2})[\/\-.](\d{1,2})(?!\d)/);
    if (di && +di[2] >= 1 && +di[2] <= 12) d = { d: +di[3], m: +di[2] - 1, y: +di[1] };
    else if (dm) d = { d: +dm[1], m: V_MON[dm[2]], y: dm[3] ? +dm[3] : null };
    else if (dn && +dn[2] >= 1 && +dn[2] <= 12) d = { d: +dn[1], m: +dn[2] - 1, y: +dn[3] };
    // the time next to the date wins; the phone's own clock in the status bar (first line) never counts
    const TM_RX = /(?<![\d.,])(\d{1,2})\s?:\s?(\d{2})(?:\s?:\s?\d{2})?(?![\d])\s*(a\.?\s?m\.?|p\.?\s?m\.?|hrs?|h\b)?/;
    const dAt = di ? di.index + di[0].length : dm ? dm.index + dm[0].length : dn ? dn.index + dn[0].length : -1;
    let tm = dAt >= 0 ? low.slice(dAt, dAt + 60).match(TM_RX) : null;
    if (!tm) {
      const skip = lines.length && /^\d{1,2}:\d{2}\b/.test(lines[0]) && !/[a-z]{4}/i.test(lines[0].replace(/\d|:|%|\bl?te\b|\b[345]g\b/gi, "")) ? lines[0].length + 3 : 0;
      tm = low.slice(skip).match(TM_RX);
    }
    if (bol && bol.sinFecha) d = null;      // a bill's issue and due dates are not the day it was paid
    if (d) {
      const now = new Date();
      let y = d.y == null ? now.getFullYear() : d.y < 100 ? 2000 + d.y : d.y;
      let hh = 12, mi = 0;
      if (tm) { hh = +tm[1]; mi = +tm[2]; const ap = (tm[3] || "").replace(/[\s.]/g, ""); if (ap === "pm" && hh < 12) hh += 12; if (ap === "am" && hh === 12) hh = 0; if (hh > 23 || mi > 59) { hh = 12; mi = 0; } }
      const dt = new Date(y, d.m, d.d, hh, mi);
      if (dt.getDate() === d.d && dt.getMonth() === d.m) {                    // never a date that doesn't exist (31/11)
        if (d.y == null && dt.getTime() > Date.now() + 864e5) dt.setFullYear(y - 1);
        out.fecha = dt.getTime(); out.hora = !!tm; out.conf++;
      }
    }

    // who: the person, company or entity on the other side. Every hint becomes a scored candidate:
    // "Yapeaste a …", "Te yapeó …", labels ("Para", "Beneficiario", "Empresa", "Remitente"…), then the bare name
    // line Yape/Plin print next to the amount. Labels for the sender count when it's an income, and vice versa.
    const deacc = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const BANKN = /^(yape\W*\d?|plin\W*\d?|bcp|interbank|bbva|scotiabank|banco[\w ]*|bim|tunki|agora|cuenta[\w ]*|ahorros?|corriente|soles|dolares|tarjeta[\w ]*|visa|mastercard)$/i;
    const NOISE = /^(?:compra|venta|operacion|pago) (?:aprobad|exitos|realizad)|documen|comprobante|voucher|operacion|fecha|hora|monto|importe|celular|numero|nro\b|n°|codigo|cci\b|comision|total|saldo|tarjeta|constancia|exitos|compart|datos de|transacci|detalle|descarga|ver mas|volver|inicio|motivo|mensaje|concepto|cuota|ahorro|terceros|propias|otros bancos|interbancari|mis cuentas|cuenta (de )?(origen|destino|cargo|abono)|^\W*$/i;
    const clean = (t) => String(t || "").replace(/[*•·|"“”«»_]+/g, " ").replace(/^[\s:.\-–>]+|[\s:\-–<]+$/g, "").replace(/(\w{3,})\.$/, "$1").replace(/\s+/g, " ").trim();
    const isName = (v) => {
      if (!v || v.length < 3 || v.length > 60) return false;
      const d = deacc(v);
      if (BANKN.test(d) || NOISE.test(d)) return false;
      const letters = (v.match(/[a-záéíóúñü]/gi) || []).length, digits = (v.match(/\d/g) || []).length;
      return letters >= 3 && digits <= 2 && letters > digits * 3 && (/[a-záéíóúñü]{4}/i.test(v) || (v.match(/[a-záéíóúñü]{3,}/gi) || []).length >= 2 || /^[A-ZÑ&]{3}$/.test(v));
    };
    const cand = [];
    const add = (v, score, dir) => { v = clean(v).replace(/^(?:a|de|para|por)\s+(?=\S{2})/i, "").replace(/\s+(s\/|us\$|\$)\s*[\d.,]+.*$/i, "").replace(/\s+\d{1,2}\s+\w{3}\.?\s+\d{4}.*$/, ""); if (isName(v)) cand.push({ v: v.slice(0, 50), score, dir }); };
    const VERB_OUT = /(?:yapeaste|plineaste|enviaste|pagaste|transferiste|le yapeaste|pago a|pagado a|enviado a|transferencia a|abonaste a)\s*(?:a\s+)?[:]?\s*(.+)$/i;
    const VERB_IN = /(?:te yape(?:o|ó)|te plin(?:eo|eó)|te envi(?:o|ó)|te transfiri(?:o|ó)|te pag(?:o|ó)|recibiste de|recibido de|abono de|deposito de|enviado por|pagado por)\s*[:]?\s*(.+)$/i;
    const L_OUT = /^(?:enviado a|pagado a|transferido a|abonado a|depositado a|para|destino|destinatario|beneficiario|nombre del (?:beneficiario|destinatario)|titular(?: de la cuenta)?(?: destino)?|cuenta destino|empresa|comercio|establecimiento|servicio|entidad|razon social|proveedor|nombre|a)\b\s*[:.\-]?\s*(.*)$/i;
    const L_IN = /^(?:enviado por|pagado por|recibido de|transferido por|de|desde|origen|ordenante|remitente|nombre del (?:ordenante|remitente)|titular (?:de la cuenta )?origen|cuenta origen|pagador|cliente)\b\s*[:.\-]?\s*(.*)$/i;
    lines.forEach((l, i) => {
      const d = deacc(l);
      let m;
      if ((m = d.match(VERB_IN))) add(l.slice(l.length - m[1].length), 9, "in");
      else if ((m = d.match(VERB_OUT))) add(l.slice(l.length - m[1].length), 9, "out");
      if ((m = d.match(L_OUT))) {
        const strong = /benef|destinat|para|empresa|comercio|establec|servicio|razon|titular|enviado a|pagado a|transferido a|abonado a|depositado a/.test(d) ? 7 : 4;
        const v = m[1] ? l.slice(l.length - m[1].length) : lines[i + 1] || "";
        add(v, strong, "out"); if (m[1] && lines[i + 1] && !isName(clean(v))) add(lines[i + 1], strong - 1, "out");
      } else if ((m = d.match(L_IN))) {
        const v = m[1] ? l.slice(l.length - m[1].length) : lines[i + 1] || "";
        add(v, 6, "in");
      }
    });
    // Yape/Plin: the name sits right below (or above) the big amount, with no label
    if (cands.length) {
      const ai = cands[0].i;
      for (const k of [ai + 1, ai + 2, ai - 1, ai + 3]) {
        const v = clean(lines[k] || "");
        if (k >= 0 && /^(?:a |de )?[a-záéíóúñü][a-záéíóúñü.'&+\- ]{2,48}$/i.test(v) && v.split(" ").length >= 2 && isName(v) && !/yapea|plinea|^te |exitos|pago|pagad|envi|transfer|recib|abon|deposit| (a|de|por)$|dic\.?$|\d/i.test(v)) { add(v, out.banco === "Yape" || out.banco === "Plin" ? 6 : 3, null); break; }
      }
    }
    // Izipay, Niubiz, Culqi…: the shop is the first name after theirs
    { const pi = lines.findIndex((l) => /izipay|niubiz|culqi|openpay|vendemas|mercado ?pago/.test(deacc(l))); if (pi >= 0) for (let k = pi + 1; k < Math.min(lines.length, pi + 4); k++) if (isName(clean(lines[k]))) { add(lines[k], 6.5, "out"); break; } }
    // Yape prints the name right above the date
    if (out.banco === "Yape" || out.banco === "Plin") { const fi = lines.findIndex((l) => /\d{1,2}\s*(?:de\s*)?(?:ene|feb|mar|abr|may|jun|jul|ago|set|sep|oct|nov|dic)/.test(deacc(l))); const v = fi > 0 ? clean(lines[fi - 1]).replace(/^a\s+/i, "") : ""; if (v.split(" ").length >= 2 && isName(v) && !/\d|yape|pline|exitos/i.test(v)) add(v, 6.5, null); }
    // "Pago de servicios" → the company is the next line ("Luz del Sur", "Sedapal", "Movistar")
    { const si = lines.findIndex((l) => /^pago de (servicios?|recibos?)\b/.test(deacc(l))); if (si >= 0) for (let k = si + 1; k < Math.min(lines.length, si + 3); k++) { const v = clean(lines[k]); if (isName(v) && !/\d/.test(v)) { add(v, 6, "out"); break; } } }
    lines.forEach((l) => { if (/\b(s\.?a\.?c|s\.?r\.?l|e\.?i\.?r\.?l|s\.?a\.?a)\.?$/i.test(l.trim()) && l.trim().split(/\s+/).length >= 2) add(l, 3, null); });
    if (!cands.length) {
      const ti = lines.findIndex((l) => /yapeaste|te yapearon|plineaste|enviaste|pago exitoso|listo|transferencia exitosa|pagaste/i.test(deacc(l)));
      for (let k = ti + 1; ti >= 0 && k < Math.min(lines.length, ti + 4); k++) { const v = clean(lines[k]).replace(/^(?:a|de|para)\s+/i, ""); if (/^[a-záéíóúñü][a-záéíóúñü.' ]{2,48}$/i.test(v) && v.split(" ").length >= 2 && isName(v)) { add(v, 4, null); break; } }
    }
    if (cand.length) {
      // prefer the side that matches what happened (paid → recipient, received → sender)
      for (const c of cand) if (out.tipo && c.dir && c.dir !== out.tipo) c.score -= 5;
      for (const c of cand) if (/\b(s\.?a\.?c?|s\.?r\.?l|e\.?i\.?r\.?l|s\.?a\.?a)\.?$/i.test(c.v)) c.score += 1;
      cand.sort((a, b) => b.score - a.score);
      const best = cand[0];
      if (best.score > 0) { out.quien = best.v; if (!out.tipo && best.dir) out.tipo = best.dir; out.conf++; }
    }
    if (bol) out.quien = bol.quien || "";
    if (out.quien) {
      const q = out.quien;
      // tidy capitals only when it's all upper or all lower case; company suffixes stay in capitals
      const mixed = /[a-záéíóúñ]/.test(q) && /[A-ZÁÉÍÓÚÑ]/.test(q);
      out.quien = (mixed ? q : q.replace(/\b([a-záéíóúñü])([a-záéíóúñü]*)/gi, (_, a, b) => a.toUpperCase() + b.toLowerCase()).replace(/(?<=\S )(De|Del|Y)(?= )/g, (x) => x.toLowerCase()))
        .replace(/\b(s\.?a\.?c|s\.?r\.?l|e\.?i\.?r\.?l|s\.?a\.?a|s\.?a)\.?$/i, (x) => x.toUpperCase()).replace(/\s*\*+\s*$/, "").trim();
    }
    return out;
  }

  // ======================= vouchers: photo + reading + review before saving =======================
  // Photos live only on this device, in IndexedDB "caja-fotos" (store "fotos"; "share" receives images shared
  // from other apps). A movement keeps only the photo's key in "foto", so JSONBin never carries images.
  const FOTO_DB = "caja-fotos";
  let fdbP = null;
  function fdb() {
    if (fdbP) return fdbP;
    const open = (ver) => new Promise((res, rej) => {
      const r = ver ? indexedDB.open(FOTO_DB, ver) : indexedDB.open(FOTO_DB);
      r.onupgradeneeded = () => { const d = r.result; for (const s of ["fotos", "share"]) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error("blocked"));
    });
    // open whatever version exists (never a lower one); add a missing store with a version bump, never touching data
    fdbP = open().then((d) => { if (d.objectStoreNames.contains("fotos") && d.objectStoreNames.contains("share")) return d; const v = d.version + 1; d.close(); return open(v); });
    fdbP.catch(() => { fdbP = null; });
    return fdbP;
  }
  const idbReq = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  async function fotoTx(store, mode, fn) { const d = await fdb(); return new Promise((res, rej) => { const tx = d.transaction(store, mode); let out; Promise.resolve(fn(tx.objectStore(store))).then((v) => { out = v; }); tx.oncomplete = () => res(out); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error("abort")); }); }
  const fotoPut = (key, rec) => fotoTx("fotos", "readwrite", (s) => { s.put(rec, key); }).then((v) => { fcQueue(key); return v; });
  const fotoGetRaw = (key) => fotoTx("fotos", "readonly", (s) => idbReq(s.get(key)));
  const fotoDel = (key) => fotoTx("fotos", "readwrite", (s) => { s.delete(key); });
  // records written by any version: a Blob, a data: URL, or {blob|full, thumb}
  async function fotoGet(key) {
    if (!key) return null;
    if (/^data:image\//.test(key)) return { full: key, thumb: key };
    let v = null; try { v = await fotoGetRaw(key); } catch (e) { return null; }
    if (!v) return null;
    if (v instanceof Blob) return { full: v, thumb: v };
    if (typeof v === "string") return { full: v, thumb: v };
    const full = v.blob || v.full || v.data || null; return full ? { full, thumb: v.thumb || full, name: v.name } : null;
  }
  const fotoUrls = new Map(), fotoMiss = new Set();
  async function fotoUrl(key, which = "thumb") {
    const k = key + "|" + which; if (fotoUrls.has(k)) return fotoUrls.get(k);
    let r = await fotoGet(key);
    if (!r && await fcFetch(key)) r = await fotoGet(key);
    if (!r) { fotoMiss.add(key); return null; }
    fotoMiss.delete(key);
    const u = typeof r[which] === "string" ? r[which] : URL.createObjectURL(r[which]); fotoUrls.set(k, u); return u;
  }
  function fotoForget(key) { for (const w of ["thumb", "full"]) { const u = fotoUrls.get(key + "|" + w); if (u && u.startsWith("blob:")) URL.revokeObjectURL(u); fotoUrls.delete(key + "|" + w); } }
  // the same key may be shared by two movements (a copy): only delete the photo when nobody uses it
  const fotosT = () => { try { return window.parent.NIDO.fotosT(); } catch (e) { return []; } };
  const fotoUsers = (key) => fotosT().filter((k) => k === key).length + Object.values({ ...data, [activo]: { movs, notas } }).reduce((n, d) => n + (d.movs || []).filter((m) => m.foto === key).length + (d.notas || []).filter((x) => x.fotos.includes(key)).length, 0);
  async function dropFoto(key) { if (!key || /^data:/.test(key) || fotoUsers(key) > 0) return; try { await fotoDel(key); } catch (e) {} fotoForget(key); fcDrop(key); }
  function hydrateFotos(root = document) {
    root.querySelectorAll("img[data-fimg]:not([src])").forEach(async (img) => {
      const k = img.dataset.fimg, u = await fotoUrl(k).catch(() => null);
      if (u) { img.src = u; return; }
      const b = img.closest(".v-ph"), a = img.closest(".alb-i");
      const why = fcOn() ? "Aún no llega del otro equipo" : "La foto no está en este equipo";
      if (b) { b.classList.add("missing"); b.dataset.fk = k; b.innerHTML = `<span class="v-miss">🧾 <span>Voucher<small>${why}</small></span></span>`; }
      else if (a) { a.classList.add("missing"); a.dataset.fk = k; img.remove(); a.insertAdjacentHTML("afterbegin", `<span class="v-miss">📷<small>${why}</small></span>`); }
    });
  }


  // ---------- the same photos on every device, through your own JSONBin ----------
  // Each photo goes to its own private bin in your JSONBin account (compressed to fit the free plan's 100 KB).
  // Your main CAJA bin only gets a tiny index doc per photo, id "x"+photo key = {kind:"fotobin", k, bin}: movements and
  // chat notes keep exactly the same format, and older versions simply ignore these docs.
  // The local copy in IndexedDB "caja-fotos" is never changed: the cloud is a second copy.
  let fotoBins = {}, fotoIdx = null, fcFails = 0, fcScanned = false;
  const fcOn = () => { if (!fotoIdx) return false; if (getSb()) return true; let c = null; try { c = getJb(); } catch (e) {} return !!(c && c.bin && c.key); };
  // in Supabase mode only copies already in Supabase count (an old JSONBin copy is uploaded again)
  const fcHas = (k) => !!fotoBins[k] && (!getSb() || /^sb:/.test(fotoBins[k]));
  const sbFotoPath = (key) => `${getSb().uid}/${String(key).replace(/[^\w.-]/g, "_")}.json`;
  const blobToData = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
  const dataToBlob = (u) => fetch(u).then((r) => r.blob());
  const JB_MAX = 98000;                                                     // free plan: 100 KB per bin
  async function fcPayload(key, r) {
    const big = !!getSb() || (() => { try { return localStorage.getItem("caja-jb-grande") === "1"; } catch (e) { return false; } })();
    const bmp = await loadBitmap(r.full);
    try {
      const t = await blobToData((await shrink(bmp, 320, 0.6)).blob);
      if (big) { const f = await blobToData(r.full); return { app: "CAJA-FOTO", k: key, t, f }; }
      for (const [mx, q] of [[1280, 0.72], [1100, 0.62], [960, 0.55], [820, 0.5], [700, 0.45], [600, 0.4]]) {
        const f = await blobToData((await shrink(bmp, mx, q)).blob);
        if (f.length + t.length + 200 < JB_MAX) return { app: "CAJA-FOTO", k: key, t, f };
      }
      return { app: "CAJA-FOTO", k: key, t, f: t };
    } finally { try { bmp.close && bmp.close(); } catch (e) {} }
  }
  const fcQ = new Set(); let fcRun = false, fcT = null;
  function fcQueue(key) { if (!key || typeof key !== "string" || /^data:/.test(key)) return; fcQ.add(key); clearTimeout(fcT); fcT = setTimeout(fcPump, 600); }
  async function fcPump() {
    if (fcRun || !fcQ.size || navigator.onLine === false || !fcOn()) return;
    fcRun = true; paintFc();
    try {
      for (const key of [...fcQ]) {
        if (!fcOn()) break;
        if (fcHas(key)) { fcQ.delete(key); continue; }
        const r = await fotoGet(key).catch(() => null);
        if (!r || typeof r.full === "string") { fcQ.delete(key); continue; }
        try {
          const body = await fcPayload(key, r);
          let bin;
          if (getSb()) { const path = sbFotoPath(key); await sb("POST", `/storage/v1/object/caja-fotos/${path}`, JSON.stringify(body), { "x-upsert": "true" }); bin = "sb:" + path; }
          else { const res = await jb("POST", "/b", getJb(), body, { "X-Bin-Private": "true", "X-Bin-Name": "CAJA foto" }); bin = res && res.metadata && res.metadata.id; }
          if (!bin) throw new Error("sin id");
          fotoBins[key] = bin;
          await fotoIdx.set("x" + key, { kind: "fotobin", k: key, bin, ts: Date.now() });
          fcQ.delete(key); fcFails = 0; fcState.err = "";
        } catch (e) { fcFails++; fcState.err = String(e && e.message || e); break; }
      }
    } finally { fcRun = false; paintFc(); }
    if (fcQ.size) { clearTimeout(fcT); fcT = setTimeout(fcPump, Math.min(300000, 10000 * Math.max(1, fcFails))); }
  }
  // every photo your movements and chat use, from every book
  const fotoKeysInUse = () => { const ks = new Set(fotosT()); for (const d of Object.values({ ...data, [activo]: { movs, notas } })) { for (const m of d.movs || []) if (m.foto) ks.add(m.foto); for (const n of d.notas || []) for (const k of n.fotos || []) ks.add(k); } return [...ks].filter((k) => typeof k === "string" && !/^data:/.test(k)); };
  // photos this device has that aren't in the cloud yet (also the ones from before this version)
  async function fcScan() { if (!fcOn()) return; for (const k of fotoKeysInUse()) if (!fcHas(k) && await fotoGetRaw(k).catch(() => null)) fcQueue(k); }
  const fcState = { err: "" };
  function paintFc() { const el = $("fcStat"); if (el) fcStatText().then((t) => { el.textContent = t; }).catch(() => {}); }
  async function fcStatText() {
    if (!fcOn()) return "";
    const all = fotoKeysInUse(); let up = 0, wait = 0;
    const where = getSb() ? "en Supabase" : "en tu JSONBin";
    for (const k of all) { if (fcHas(k)) up++; else if (await fotoGetRaw(k).catch(() => null)) wait++; }
    if (wait) return `Fotos: ${up} ${where}, ${wait} por subir${navigator.onLine === false ? " (sin internet)" : fcState.err ? " (reintentando)" : "…"}`;
    return all.length ? `Fotos: las ${up} están ${where} ✓` : "";
  }
  // a photo this device doesn't have: bring it from JSONBin and keep it here (so next time it opens offline)
  const fcGetting = new Map(), fcNo = new Map();
  function fcFetch(key) {
    if (!key || typeof key !== "string" || /^data:/.test(key) || !fcOn() || !fotoBins[key]) return Promise.resolve(false);
    if (fcGetting.has(key)) return fcGetting.get(key);
    const pr = (async () => {
      if (navigator.onLine === false) return false;
      const last = fcNo.get(key); if (last && Date.now() - last < 40000) return false;
      try {
        const bin = fotoBins[key];
        const rec = /^sb:/.test(bin) ? (getSb() ? await sb("GET", `/storage/v1/object/authenticated/caja-fotos/${bin.slice(3)}`) : null) : await jb("GET", `/b/${bin}/latest`, getJb(), undefined, { "X-Bin-Meta": "false" });
        if (!rec || typeof rec.f !== "string" || !/^data:image\//.test(rec.f)) { fcNo.set(key, Date.now()); return false; }
        if (await fotoGetRaw(key).catch(() => null)) return true;      // never overwrite a local photo
        const full = await dataToBlob(rec.f), thumb = /^data:image\//.test(rec.t || "") ? await dataToBlob(rec.t) : full;
        await fotoTx("fotos", "readwrite", (st) => { st.put({ blob: full, thumb, ts: Date.now(), name: "", nube: 1 }, key); });
        return true;
      } catch (e) { fcNo.set(key, Date.now()); return false; }
    })();
    fcGetting.set(key, pr); pr.finally(() => fcGetting.delete(key));
    return pr;
  }
  // deleting a photo (nobody uses it any more) also frees its bin
  function fcDrop(key) {
    const bin = fotoBins[key]; if (!bin || !fcOn()) return;
    delete fotoBins[key];
    fotoIdx.del("x" + key).catch(() => {});
    if (/^sb:/.test(bin)) { if (getSb()) sb("DELETE", "/storage/v1/object/caja-fotos", { prefixes: [bin.slice(3)] }).catch(() => {}); }
    else if (getJb()) jb("DELETE", `/b/${bin}`, getJb()).catch(() => {});
  }
  // photos that hadn't arrived yet: try again every minute while CAJA is open
  setInterval(async () => {
    if (document.hidden || navigator.onLine === false || !fcOn()) return;
    const miss = [...document.querySelectorAll("[data-fk].missing")]; if (!miss.length) return;
    let got = false; for (const el of miss.slice(0, 12)) if (await fcFetch(el.dataset.fk)) got = true;
    if (got && typeof render === "function") render();
  }, 60000);
  window.addEventListener("online", () => { setTimeout(() => fcScan().catch(() => {}), 3000); });
  setInterval(() => { if (!document.hidden && !fcRun) fcScan().catch(() => {}); }, 300000);

  // shrink to 1600 px JPG (and a small copy for the chat); keeps the photo upright
  async function loadBitmap(file) {
    try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) {}
    return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { res(im); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error("No pude abrir esa imagen")); }; im.src = u; });
  }
  async function shrink(bmp, max, q) {
    const w0 = bmp.width || bmp.naturalWidth, h0 = bmp.height || bmp.naturalHeight, k = Math.min(1, max / Math.max(w0, h0));
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((res) => c.toBlob(res, "image/jpeg", q));
    if (!blob) throw new Error("No pude comprimir la imagen");
    return { blob, canvas: c };
  }
  async function preparePhoto(file) {
    if (!file || !/^image\//.test(file.type || "image/")) throw new Error("Ese archivo no es una imagen");
    const bmp = await loadBitmap(file);
    const full = await shrink(bmp, 1600, 0.85), thumb = await shrink(bmp, 520, 0.72);
    // the reader works on a sharper copy; long screenshots keep their width
    const w0 = bmp.width || bmp.naturalWidth, h0 = bmp.height || bmp.naturalHeight, lim = Math.max(w0, h0) / Math.min(w0, h0) > 2.4 ? 4200 : 2300;
    const ocr = Math.max(w0, h0) > 1600 ? (() => { const k = Math.min(1, lim / Math.max(w0, h0), 1500 / Math.min(w0, h0)), c = document.createElement("canvas"); c.width = Math.round(w0 * k); c.height = Math.round(h0 * k); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height); return c; })() : full.canvas;
    try { bmp.close && bmp.close(); } catch (e) {}
    return { full: full.blob, thumb: thumb.blob, canvas: full.canvas, ocr, w: full.canvas.width, h: full.canvas.height };
  }

  // Tesseract.js, Spanish. Files are tried from this site first (lib/ocr, offline after the first time) and, if the
  // site was published without that folder or a file fails, from the public CDN. Nothing but the library is
  // downloaded: the photo never leaves the phone.
  let ocrW = null, ocrIdle = null, ocrProg = null;
  const absUrl = (p) => new URL(p, location.href).href;
  const OCR_SRC = [
    () => ({ lib: "lib/ocr/tesseract.min.js", workerPath: absUrl("lib/ocr/worker.min.js"), corePath: absUrl("lib/ocr/"), langPath: absUrl("lib/ocr") }),
    () => ({ lib: "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js", workerPath: "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js", corePath: "https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1/", langPath: "https://cdn.jsdelivr.net/npm/@tesseract.js-data/spa/4.0.0_best_int" }),
  ];
  const withTimeout = (pr, ms, msg) => Promise.race([pr, new Promise((_, ko) => setTimeout(() => ko(new Error(msg)), ms))]);
  let ocrLastErr = "";
  async function ocrWorker() {
    clearTimeout(ocrIdle);
    if (ocrW) return ocrW;
    ocrW = (async () => {
      let lastErr = null;
      for (const src of OCR_SRC) {
        const o = src();
        try {
          if (!window.Tesseract) await loadScript(o.lib);
          if (!window.Tesseract || !Tesseract.createWorker) throw new Error("la librería no cargó");
          const w = await withTimeout(Tesseract.createWorker("spa", 1, {
            workerPath: o.workerPath, corePath: o.corePath, langPath: o.langPath, gzip: true,
            cacheMethod: "none",        // the service worker keeps the files; a half-saved copy can never get stuck
            logger: (m) => { if (ocrProg && m && typeof m.progress === "number") ocrProg(m.status, m.progress); },
            errorHandler: (e) => { ocrLastErr = String(e && e.message || e); },
          }), 120000, "tardó demasiado en prepararse");
          await w.setParameters({ tessedit_pageseg_mode: "3", preserve_interword_spaces: "1" });
          return w;
        } catch (e) { lastErr = e; ocrLastErr = String(e && e.message || e); }
      }
      throw lastErr || new Error("no disponible");
    })();
    ocrW.catch(() => { ocrW = null; });
    return ocrW;
  }
  const ocrRelease = () => { clearTimeout(ocrIdle); ocrIdle = setTimeout(async () => { const w = ocrW; ocrW = null; try { (await w).terminate(); } catch (e) {} }, 240000); };
  // start the reader while the person is still choosing the photo: on a phone that saves several seconds
  const ocrWarm = () => { try { ocrWorker().then(ocrRelease, () => {}); } catch (e) {} };
  // ---------- preparar la imagen antes de leer: fondo parejo, texto siempre oscuro, foto derecha ----------
  // Each pixel is compared with the paper around it, so shadows, dark photos and white cards on purple all
  // come out as dark text on white in one image.
  function prepOcr(src, ang, W1) {
    ang = ang || 0;
    const q = ((Math.round(ang / 90) % 4) + 4) % 4, w0 = q % 2 ? src.height : src.width, h0 = q % 2 ? src.width : src.height;
    const k = Math.min(3, Math.max(0.3, (W1 || Math.min(1700, Math.max(1500, w0))) / w0), Math.sqrt(9e6 / (w0 * h0)));
    const W = Math.round(w0 * k), H = Math.round(h0 * k), c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.fillStyle = "#808080"; x.fillRect(0, 0, W, H);
    x.translate(W / 2, H / 2); x.rotate(ang * Math.PI / 180); x.scale(k, k); x.drawImage(src, -src.width / 2, -src.height / 2); x.setTransform(1, 0, 0, 1, 0, 0);
    const im = x.getImageData(0, 0, W, H), d = im.data, N = W * H, g = new Uint8Array(N);
    for (let i = 0, p = 0; p < N; i += 4, p++) g[p] = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    // paper shade: median of small tiles, then median of the neighbouring tiles (text never fills half of them)
    const B = Math.max(8, Math.round(W / 90)), gw = Math.ceil(W / B), gh = Math.ceil(H / B), t0 = new Float32Array(gw * gh), t1 = new Float32Array(gw * gh), v = [];
    for (let b = 0; b < gh; b++) for (let a = 0; a < gw; a++) { v.length = 0; for (let y = b * B; y < Math.min(H, b * B + B); y += 2) for (let xx = a * B; xx < Math.min(W, a * B + B); xx += 2) v.push(g[y * W + xx]); v.sort((m, n) => m - n); t0[b * gw + a] = v[v.length >> 1]; }
    for (let b = 0; b < gh; b++) for (let a = 0; a < gw; a++) { v.length = 0; for (let j = b - 6; j <= b + 6; j += 2) for (let i = a - 6; i <= a + 6; i += 2) if (j >= 0 && i >= 0 && j < gh && i < gw) v.push(t0[j * gw + i]); v.sort((m, n) => m - n); t1[b * gw + a] = v[v.length >> 1]; }
    const D = new Uint8Array(N), hist = new Uint32Array(256);
    for (let y = 0; y < H; y++) {
      const fy = Math.min(gh - 1, Math.max(0, y / B - 0.5)), b0 = Math.floor(fy), b1 = Math.min(gh - 1, b0 + 1), ty = fy - b0;
      for (let xx = 0; xx < W; xx++) {
        const fx = Math.min(gw - 1, Math.max(0, xx / B - 0.5)), a0 = Math.floor(fx), a1 = Math.min(gw - 1, a0 + 1), tx = fx - a0;
        const bg = (t1[b0 * gw + a0] * (1 - tx) + t1[b0 * gw + a1] * tx) * (1 - ty) + (t1[b1 * gw + a0] * (1 - tx) + t1[b1 * gw + a1] * tx) * ty;
        const p = y * W + xx, e = Math.min(255, Math.abs(g[p] - bg) * 150 / Math.max(40, bg < 128 ? 255 - bg : bg)); D[p] = e; hist[D[p]]++;
      }
    }
    let ac = 0, top = 255; for (; top > 30; top--) { ac += hist[top]; if (ac > N * 0.03) break; }
    const f = 255 / Math.max(24, top), piso = Math.max(3, top * 0.12);
    for (let p = 0, i = 0; p < N; p++, i += 4) d[i] = d[i + 1] = d[i + 2] = 255 - Math.min(255, Math.max(0, D[p] - piso) * f * 1.1);
    x.putImageData(im, 0, 0); return c;
  }
  // how crooked the photo is, in degrees (90 = lying on its side): lines of text make sharp steps when they are level
  function inclinacion(src) {
    const c = prepOcr(src, 0, Math.min(700, Math.round(700 * Math.min(1, src.width / src.height * 1.6)))), W = c.width, H = c.height, d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, W, H).data, P = [];
    {
      // only letter-sized marks count: the edge of a card, a photo or a table would pull the angle their way
      const on = new Uint8Array(W * H), pila = [], M = W * 0.075; for (let p = 0; p < W * H; p++) on[p] = d[p * 4] < 130 ? 1 : 0;
      for (let p = 0; p < W * H; p++) if (on[p]) { const v = []; let a = W, b = 0, t = H, z = 0; on[p] = 0; pila.push(p); while (pila.length) { const q = pila.pop(), x = q % W, y = (q - x) / W; v.push(x - W / 2, y - H / 2); if (x < a) a = x; if (x > b) b = x; if (y < t) t = y; if (y > z) z = y; for (const n of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) if (n >= 0 && n < W * H && on[n]) { on[n] = 0; pila.push(n); } } const w = b - a + 1, h = z - t + 1; if (w < M * 1.6 && h < M * 1.6 && (w < M || h < M * 0.4) && Math.max(w, h) > 3 && a > 1 && b < W - 2) for (const n of v) P.push(n); }
    }
    if (P.length < 400) return 0;
    const paso = 2 * Math.max(1, Math.floor(P.length / 60000)), R = Math.ceil(Math.hypot(W, H) / 2) + 2;
    const nota = (a) => { const s = Math.sin(a * Math.PI / 180), k = Math.cos(a * Math.PI / 180), h = new Float32Array(R * 2 + 2); for (let i = 0; i < P.length; i += paso) h[Math.round(P[i] * s + P[i + 1] * k) + R]++; let t = 0; for (let i = 1; i < h.length; i++) t += (h[i] - h[i - 1]) ** 2; return t; };
    const mejor = (base) => { let a = base, n = nota(base) * 1.04; for (let i = -15; i <= 15; i++) { const v = nota(base + i); if (v > n) { n = v; a = base + i; } } for (let i = -4; i <= 4; i++) { const v = nota(a + i * 0.2); if (v > n) { n = v; a += i * 0.2; } } return { a, n }; };
    const r0 = mejor(0), r1 = mejor(90);
    return r1.n > r0.n * 1.25 ? r1.a : r0.a;
  }
  // rebuild the printed rows from where each word is: "Total ........ S/ 86.40" stays in one line
  function lineasDe(data) {
    const U = [];
    for (const b of (data && data.blocks) || []) for (const pa of b.paragraphs || []) for (const ln of pa.lines || []) {
      let g = null;
      for (const w of ln.words || []) {
        if (!w.bbox || !String(w.text || "").trim() || w.confidence < 12) continue;
        const h = w.bbox.y1 - w.bbox.y0;
        if (g && w.bbox.x0 - g.x1 < Math.max(h, g.h) * 2.2) { g.ws.push(w); g.x1 = w.bbox.x1; g.y0 = w.bbox.y0; g.y1 = w.bbox.y1; g.h = h; }
        else U.push(g = { ws: [w], x0: w.bbox.x0, x1: w.bbox.x1, y0: w.bbox.y0, y1: w.bbox.y1, h });
        if (g.ws.length === 1) { g.a0 = w.bbox.y0; g.a1 = w.bbox.y1; }
      }
    }
    U.sort((a, b) => a.x0 - b.x0); const F = [];
    for (const u of U) {
      let best = null, bs = 0.45;
      for (const f of F) { const z = f[f.length - 1]; if (z.x1 > u.x0 + 12) continue; const ov = (Math.min(z.y1, u.a1) - Math.max(z.y0, u.a0)) / Math.max(1, Math.min(z.y1 - z.y0, u.a1 - u.a0)); if (ov > bs) { bs = ov; best = f; } }
      if (best) best.push(u); else F.push([u]);
    }
    return F.map((f) => ({ y: f[0].a0, ws: f.flatMap((u) => u.ws), text: f.map((u) => u.ws.map((w) => w.text).join(" ")).join("  ") })).sort((a, b) => a.y - b.y);
  }
  const RX_NUM = /^(?:s\/?\.?|us\$|\$)?\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?$|^(?:s\/?\.?|\$)?\d{1,6}[.,]\d{1,2}$/i;
  // read one amount again, alone: every digit is cut out and set apart from its neighbours (tight, heavy numbers
  // confuse the reader), and the decimal point and the small raised cents are taken from their shape and place
  async function releer(w, src, bb) {
    const h0 = bb.y1 - bb.y0, pd = Math.round(h0 * 0.18), x0 = Math.max(0, bb.x0 - pd), y0 = Math.max(0, bb.y0 - pd), W = Math.min(src.width, bb.x1 + pd) - x0, H = Math.min(src.height, bb.y1 + pd) - y0;
    if (W < 8 || H < 8) return null;
    const d = src.getContext("2d", { willReadFrequently: true }).getImageData(x0, y0, W, H).data, on = new Uint8Array(W * H), pila = []; let G = [];
    for (let p = 0; p < W * H; p++) on[p] = d[p * 4] < 140 ? 1 : 0;
    for (let p = 0; p < W * H; p++) if (on[p]) { const g = { a: W, b: 0, t: H, z: 0, px: [] }; on[p] = 0; pila.push(p); while (pila.length) { const q = pila.pop(), x = q % W, y = (q - x) / W; g.px.push(q); if (x < g.a) g.a = x; if (x > g.b) g.b = x; if (y < g.t) g.t = y; if (y > g.z) g.z = y; for (const n of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) if (n >= 0 && n < W * H && on[n]) { on[n] = 0; pila.push(n); } } G.push(g); }
    const alto = (q) => q.z - q.t + 1; G = G.filter((q) => alto(q) >= h0 * 0.06 && q.b > q.a).sort((m, n) => m.a - n.a);
    // a digit broken in two by the photo is one digit again
    const gl = []; for (const q of G) { const u = gl[gl.length - 1]; if (u && Math.min(u.b, q.b) - Math.max(u.a, q.a) > Math.min(u.b - u.a, q.b - q.a) * 0.6) { u.a = Math.min(u.a, q.a); u.b = Math.max(u.b, q.b); u.t = Math.min(u.t, q.t); u.z = Math.max(u.z, q.z); for (const n of q.px) u.px.push(n); } else gl.push(q); }
    if (!gl.length) return null;
    const M = Math.max(...gl.map(alto)), gr = gl.filter((q) => alto(q) > M * 0.72);
    // kinds: D full-size sign · p point or comma on the base line · c smaller sign (S/ before, cents after)
    for (const q of gl) { const v = gr.reduce((m, n) => (Math.abs(n.a - q.a) < Math.abs(m.a - q.a) && n !== q ? n : m), gr[0]); q.k = alto(q) > M * 0.72 ? "D" : alto(q) < M * 0.36 && q.t > v.t + alto(v) * 0.5 && q.b - q.a < M * 0.4 ? "p" : alto(q) < M * 0.3 ? "x" : "c"; }
    let s = gl.filter((q) => q.k !== "x"); const i0 = s.findIndex((q) => q.k === "D"); if (i0 < 0) return null; let i1 = s.length - 1; while (s[i1].k !== "D") i1--;
    const main = s.slice(i0, i1 + 1).filter((q) => q.k !== "c"), cola = s.slice(i1 + 1).filter((q) => q.k === "c" && q.a - s[i1].b < M * 1.4);
    const pinta = async (L, wl) => {
      const mh = Math.max(...L.map(alto)), k = 44 / mh, gap = 9, c = document.createElement("canvas"); c.width = Math.round(L.reduce((n, q) => n + (q.b - q.a + 1) * k + gap, 0)) + 40; c.height = 84;
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; let px = 20;
      for (const q of L) { const qw = q.b - q.a + 1; const gc = document.createElement("canvas"); gc.width = qw + 2; gc.height = alto(q) + 2; const gx = gc.getContext("2d"), gi = gx.createImageData(gc.width, gc.height); gi.data.fill(255); for (const n of q.px) { const nx = n % W, ny = (n - nx) / W; for (let j = -1; j <= 1; j++) for (let e = -1; e <= 1; e++) { const m = (ny - q.t + 1 + j) * gc.width + nx - q.a + 1 + e, s0 = (ny + j) * W + nx + e; if (nx - q.a + 1 + e >= 0 && nx - q.a + 1 + e < gc.width && m >= 0 && m * 4 < gi.data.length && s0 >= 0 && s0 < W * H && nx + e >= 0 && nx + e < W) gi.data[m * 4] = gi.data[m * 4 + 1] = gi.data[m * 4 + 2] = d[s0 * 4]; } } gx.putImageData(gi, 0, 0); x.drawImage(gc, px, 64 - alto(q) * k, qw * k, alto(q) * k); px += qw * k + gap; }
      await w.setParameters({ tessedit_pageseg_mode: "7", tessedit_char_whitelist: wl });
      try { return String((await w.recognize(c)).data.text || "").replace(/\s/g, ""); } finally { await w.setParameters({ tessedit_pageseg_mode: "3", tessedit_char_whitelist: "" }); }
    };
    const dg = main.filter((q) => q.k === "D"); let t = await pinta(dg, "0123456789S/$");
    t = t.replace(/^.{0,2}\//, "").replace(/^[S$]+/, ""); const pega = main.some((q) => q.k === "D" && q.b - q.a > M * 0.95);
    if (/[\/$]/.test(t)) return null; t = t.replace(/S/g, "5"); if (!/^\d{1,9}$/.test(t)) return null;
    const lp = main.map((q) => q.k).lastIndexOf("p"), tras = lp > 0 ? main.slice(lp + 1).length : 0;
    if (lp > 0 && (tras === 2 || pega && tras === 1) && t.length > 2) return Math.round(+t) / 100;
    if (lp > 0 && tras === 1 && !pega && t.length > 1) return Math.round(+t * 10) / 100;
    if (cola.length >= 1 && cola.length <= 2) { const e = (await pinta(cola, "0123456789")).replace(/\D/g, ""); if (e.length === 2) return +(t + "." + e); }
    return +t > 0 && +t < 1e7 ? +t : null;
  }
  // where the biggest number is, found by shape alone (the reader sometimes skips the amount because it is so large)
  function filasGrandes(src) {
    const k = Math.min(1, 640 / src.width), c = document.createElement("canvas"); c.width = Math.round(src.width * k); c.height = Math.round(src.height * k);
    const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(src, 0, 0, c.width, c.height);
    const W = c.width, H = c.height, d = x.getImageData(0, 0, W, H).data, on = new Uint8Array(W * H), C = [], pila = []; for (let p = 0; p < W * H; p++) on[p] = d[p * 4] < 150 ? 1 : 0;
    for (let p = 0; p < W * H; p++) if (on[p]) { let n = 0, a = W, b = 0, t = H, z = 0; on[p] = 0; pila.push(p); while (pila.length) { const q = pila.pop(), qx = q % W, qy = (q - qx) / W; n++; if (qx < a) a = qx; if (qx > b) b = qx; if (qy < t) t = qy; if (qy > z) z = qy; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = qx + dx, ny = qy + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < H && on[ny * W + nx]) { on[ny * W + nx] = 0; pila.push(ny * W + nx); } } } if (z - t >= 8 && n > 20 && a > 1 && b < W - 2 && t > H * 0.02) C.push({ a, b, t, z, h: z - t + 1, w: b - a + 1, n }); }
    const med = C.map((q) => q.h).sort((m, n) => m - n)[C.length >> 1] || 1, cand = C.filter((q) => q.h > med * 1.5 && q.h < W * 0.25 && q.w < q.h * 3.2 && q.w > q.h * 0.12 && q.n > q.w * q.h * 0.14).sort((m, n) => m.a - n.a), F = [];
    for (const q of cand) { const f = F.find((f) => { const u = f[f.length - 1]; return Math.abs(u.h - q.h) < Math.max(u.h, q.h) * 0.22 && Math.abs(u.z - q.z) < u.h * 0.2 && q.a - u.b < u.h * 0.75; }); if (f) f.push(q); else F.push([q]); }
    return F.map((f) => { const h = Math.max(...f.map((q) => q.h)); let a = f[0].a, b = f[f.length - 1].b, t = Math.min(...f.map((q) => q.t)), z = Math.max(...f.map((q) => q.z));
      for (const q of C) if (q.h < h * 0.75 && q.z <= z + h * 0.12 && q.t >= t - h * 0.12) { if (q.a > b && q.a - b < h * 0.35) b = q.b; } for (const q of C) if (q.h < h * 0.75 && q.z <= z + h * 0.12 && q.t >= t - h * 0.12 && q.a > b && q.a - b < h * 0.35) b = q.b;
      return { h: h / k, x0: Math.floor(a / k), x1: Math.ceil((b + 1) / k), y0: Math.floor(t / k), y1: Math.ceil((z + 1) / k) }; }).filter((f) => f.x1 - f.x0 < src.width * 0.8).sort((m, n) => n.h - m.h).slice(0, 4);
  }
  function numDe(s) {
    let v = String(s || "").replace(/\s/g, "").replace(/[oO]/g, "0").replace(/[.,]+$/, "");
    if (/^\d{1,3}([.,]\d{3})+[.,]\d{1,2}$/.test(v)) v = v.slice(0, v.search(/[.,]\d{1,2}$/)).replace(/[.,]/g, "") + "." + v.match(/\d+$/)[0];
    else if (/^\d{1,3}([.,]\d{3})+$/.test(v)) v = v.replace(/[.,]/g, "");
    else if (/^\d+[.,]\d{1,2}$/.test(v)) v = v.replace(",", ".");
    else if (!/^\d+$/.test(v)) return null;
    const n = parseFloat(v); return n > 0 && n < 1e7 ? Math.round(n * 100) / 100 : null;
  }

  // ---------- boletas, facturas, tickets de tarjeta y recibos ----------
  const llano = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  function parseBoleta(lines) {
    const L = lines.map(llano), todo = L.join("\n");
    const recibo = /suministro|total a pagar|recibo n|fecha de vencimiento|\bvencimiento\b|ultimo dia de pago|consumo del mes/.test(todo) && !/pago (exitoso|realizado)|operacion exitosa|constancia|boleta (de venta )?electr|factura electr|vuelto|cajer[oa]/.test(todo);
    const senas = [/boleta( de venta)?|factura|nota de venta|ticket/, /\br\.?\s?u\.?\s?c\b/, /\bi\.?\s?g\.?\s?v\b/, /op\.?\s*gravad|subtotal|sub total/, /vuelto|efectivo/, /copia (de )?cliente|aprobad[ao]|\blote\b|\bterminal\b|\bniubiz\b|\bizipay\b/, /cajer[oa]|\bcaja\b/, /gracias por su (compra|visita|preferencia)/].filter((r) => r.test(todo)).length;
    if (!recibo && senas < 2 || /yapeaste|te yapearon|plineaste|transferencia exitosa|numero de operacion/.test(todo)) return null;
    const NUM = /(\d{1,3}(?:[.,]\s?\d{3})+[.,]\s?\d{2}|\d{1,6}\s?[.,]\s?\d{2})(?!\d|\s?%|[\/-])/g, ult = (l) => { const m = [...String(l || "").matchAll(NUM)]; return m.length ? numDe(m[m.length - 1][1]) : null; };
    const val = (i) => { const a = ult(lines[i]); return a != null ? a : /\d/.test(lines[i]) ? null : ult(lines[i + 1]); };
    const busca = (rx, no) => { const r = []; L.forEach((l, i) => { if (rx.test(l) && !(no && no.test(l))) { const v = val(i); if (v != null) r.push({ v, i }); } }); return r; };
    const tot = busca(/t[o0]ta[l1i]|importe a pagar|neto a pagar|monto a pagar/, /sub\s?-?\s?total|descuento|ahorr|gravad|exonerad|inafect|gratuit|i\.?\s?g\.?\s?v|items|articulos|unidades|puntos|deuda anterior/), pri = tot.filter((x) => /pagar|importe|venta/.test(L[x.i]));
    const sum = (r) => (r.length ? r[r.length - 1].v : null), ef = sum(busca(/efectivo|entregado|recibido|paga con/)), vu = sum(busca(/vuelto|cambio/)), grav = sum(busca(/gravad|sub\s?-?\s?total|base imp/)), igv = sum(busca(/\bi\.?\s?g\.?\s?v\b/, /gravad/));
    const cent = (n) => Math.round(n * 100) / 100, pruebas = []; if (ef != null && vu != null && ef > vu) pruebas.push(cent(ef - vu)); if (grav != null && igv != null) pruebas.push(cent(grav + igv));
    const out = { clase: recibo ? "recibo" : "boleta", tipo: "out" }, pick = pri[pri.length - 1] || tot[tot.length - 1];
    const okp = (v) => pruebas.some((p) => Math.abs(p - v) < 0.02);
    const firme = tot.find((x) => okp(x.v));
    if (firme) { out.monto = firme.v; out.firme = true; out.ti = firme.i; }
    else if (pruebas.length === 2 && Math.abs(pruebas[0] - pruebas[1]) < 0.02) { out.monto = pruebas[0]; out.firme = true; }
    else if (pick) { out.monto = pick.v; out.ti = pick.i; if (tot.filter((x) => x.v === pick.v).length > 1) out.firme = true; }
    else if (pruebas.length) { out.monto = pruebas[0]; out.duda = true; }
    out.cur = /us\$|dolares/.test(todo) && !/s\/|soles/.test(todo) ? "USD" : "PEN";
    const sn = todo.toUpperCase().match(/\b([BFE][A-Z0-9O]{3})\s?[-–—]\s?(\d{3,8})\b/); if (sn) out.op = sn[1].slice(0, 1) + sn[1].slice(1).replace(/O/g, "0") + "-" + sn[2];
    // the shop: its name is printed at the top, before the address and the RUC
    const NO = /niubiz|izipay|culqi|openpay|visanet|visa|mastercard|r\.?\s?u\.?\s?c|boleta|factura|ticket|electronic|fecha|hora|\bcaja\b|cajer|^(av|jr|ca|calle|psje|urb|mz|lote|carretera|local|tienda (n|\d)|sucursal|telf|tel|direccion|central|domicilio)\b|www\.|\.com|venta|recibo|total|cliente|terminal|suministro|consumo|alumbrado|vencimiento|emision|periodo|importe|lima\b.*\d|^\W*$/;
    const EMP = todo.match(/luz del sur|pluz energia|enel|sedapal|calidda|movistar|claro|entel|bitel|\bwin\b|directv|hidrandina|electro(?!nic)\w+|sedalib|seda\w+/); if (recibo && EMP) out.quien = EMP[0].replace(/(^| )(\w)/g, (x) => x.toUpperCase()).replace(/ Del /, " del ");
    const pos = L.findIndex((l) => /\br\.?\s?u\.?\s?c\b|boleta|factura/.test(l)), hasta = pos > 0 ? Math.min(pos + 1, 8) : 6;
    for (let i = 0; !out.quien && i < Math.min(lines.length, hasta); i++) {
      const v = lines[i].replace(/[^\p{L}\p{N}.&'\- ]+/gu, " ").replace(/\s+/g, " ").replace(/^(?:\S{1,2} )+(?=\S{4})/, "").replace(/(?: [^\sAaYy]{1,2})+$/, "").trim(), let_ = (v.match(/\p{L}/gu) || []).length;
      if (v.length < 4 || v.length > 48 || let_ < v.replace(/ /g, "").length * 0.75 || NO.test(llano(v)) || !/\p{L}{4}/u.test(v)) continue;
      out.quien = v; break;
    }
    if (recibo) out.sinFecha = true;
    return out;
  }

  // ---------- captura con varios movimientos (historial de Yape, BCP, BBVA…) ----------
  const FECHA_L = (s) => {
    const l = llano(s); let m = l.match(/(\d{1,2})\s*(?:de\s*)?(ene|feb|mar|abr|may|jun|jul|ago|set|sep|oct|nov|dic)[a-z]*\.?,?\s*(?:de\s*|del\s*)?(\d{4})?/), d = null; const n = new Date();
    if (m) d = new Date(m[3] ? +m[3] : n.getFullYear(), V_MON[m[2]], +m[1], 12); else if ((m = l.match(/(?<![\d.,])(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{4}|\d{2}))?(?!\d)/)) && +m[2] <= 12 && +m[1] <= 31) d = new Date(m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : n.getFullYear(), +m[2] - 1, +m[1], 12);
    else if (/\bhoy\b/.test(l)) d = new Date(n.getFullYear(), n.getMonth(), n.getDate(), 12); else if (/\bayer\b/.test(l)) d = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1, 12);
    if (!d || isNaN(d)) return null; if (d > Date.now() + 864e5 && !(m && m[3])) d.setFullYear(d.getFullYear() - 1);
    const t = l.match(/(\d{1,2}):(\d{2})\s*(a|p)?/); if (t && +t[1] < 24 && +t[2] < 60) { let h = +t[1]; if (t[3] === "p" && h < 12) h += 12; if (t[3] === "a" && h === 12) h = 0; d.setHours(h, +t[2]); }
    return { ts: d.getTime(), hora: !!t };
  };
  function parseLista(lines) {
    const todo = llano(lines.join("\n")); if (/yapeaste|te yapearon|plineaste|numero de operacion|nro\.? de operacion|codigo de operacion|\br\.?u\.?c\b|\bigv\b|boleta|total a pagar|\bvuelto\b/.test(todo)) return null;
    const RX = /^(.*?)[\s.:]*([-–—−+~]?)\s*(s\s?[\/|Il!]\s?\.?|[4-9]\/|us\s?\$|\$)?\s*([-–—−+]?)\s*(\d{1,3}(?:[.,]\s?\d{3})*[.,]\s?\d{2}|\d{1,6}[.,]\s?\d{2})\s*[)>›»|]*$/i, out = []; let cab = null, conSigno = false;
    lines.forEach((l, li) => {
      if (/^\W*(ultimos )?movimientos\W*$/i.test(llano(l))) { out.length = 0; return; }
      const m = l.replace(/\s+/g, " ").trim().match(RX), f = FECHA_L(l);
      if (m) {
        const v = numDe(m[5]); let q = m[1].replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}.)]+$/gu, "").trim();
        if (v == null || !q && /saldo|disponible/i.test(lines[li - 1] || "") || /saldo|disponible|contable|\btotal|limite|linea de|ingresos|gastos|egresos/i.test(q)) return;
        const fq = q && FECHA_L(q); if (fq) q = q.replace(/\d{1,2}\s*(?:de\s*)?(?:ene|feb|mar|abr|may|jun|jul|ago|set|sep|oct|nov|dic)[a-z]*\.?,?\s*(?:de\s*|del\s*)?(?:\d{4})?|\d{1,2}[\/-]\d{1,2}(?:[\/-]\d{2,4})?|\d{1,2}:\d{2}\s*(?:[ap]\.?\s?m\.?)?/gi, " ").replace(/\s+/g, " ").replace(/^[^\p{L}]+|[\s\-|·]+$/gu, "").trim();
        const s = m[2] || m[4], signo = /[-–—−~]/.test(s) ? "out" : s === "+" ? "in" : null; if (signo === "out") conSigno = true;
        out.push({ li, quien: (q.match(/\p{L}/gu) || []).length >= 3 ? q.slice(0, 50) : "", monto: v, signo, cur: /\$/.test(m[3] || "") && !/s\s?\//i.test(m[3]) ? "USD" : "PEN", fecha: fq ? fq.ts : null, cab: cab && cab.ts });
        return;
      }
      if (f) { const u = out[out.length - 1]; if (u && u.fecha == null && f.hora && u.libre !== false) { u.fecha = f.ts; u.libre = false; } else if (!f.hora) { cab = f; } return; }
      const u = out[out.length - 1], t = l.replace(/^[^\p{L}]+/u, "").trim(); if (u && !u.quien && (t.match(/\p{L}/gu) || []).length >= 3) u.quien = t.slice(0, 50);
    });
    const R = out.map((x) => ({ li: x.li, signo: x.signo, quien: x.quien, monto: x.monto, cur: x.cur, fecha: x.fecha != null ? x.fecha : x.cab || null, tipo: x.signo || (/abono|deposito|haberes|sueldo|te (yape|plin|envi)|recib|devoluc|interes gan/i.test(llano(x.quien)) ? "in" : conSigno ? "in" : /^(pago|compra|ret|yape a|plin a|transf.* a )/i.test(x.quien) ? "out" : "out"), duda: !x.signo && !conSigno }));
    const fechas = R.filter((x) => x.fecha).length, con = R.filter((x) => x.quien).length;
    return R.length >= 2 && con >= R.length * 0.6 && (fechas >= 1 || /movimientos|historial|actividad|ultimas operaciones/.test(todo)) && (R.length >= 3 || fechas >= 2 || /movimientos|historial/.test(todo)) ? R.slice(0, 40) : null;
  }

  // last try for hard photos (blurry, dark, low contrast): each pixel is compared with its own neighbourhood,
  // so dark text on a gray card and light text on purple both come out black on white. invert = the other polarity
  function ocrBinary(src, invert) {
    const k = Math.max(1, Math.min(2.5, 1600 / src.width));
    const W = Math.round(src.width * k), H = Math.round(src.height * k);
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(src, 0, 0, W, H);
    const im = x.getImageData(0, 0, W, H), d = im.data, g = new Float32Array(W * H), I = new Float64Array((W + 1) * (H + 1));
    for (let i = 0, p = 0; p < W * H; i += 4, p++) { const v = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114; g[p] = invert ? 255 - v : v; }
    for (let y = 0; y < H; y++) { let row = 0; for (let xx = 0; xx < W; xx++) { row += g[y * W + xx]; I[(y + 1) * (W + 1) + xx + 1] = I[y * (W + 1) + xx + 1] + row; } }
    const r = Math.max(8, Math.round(W / 40));
    for (let y = 0; y < H; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
      for (let xx = 0; xx < W; xx++) {
        const x0 = Math.max(0, xx - r), x1 = Math.min(W, xx + r + 1);
        const sum = I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0];
        const mean = sum / ((x1 - x0) * (y1 - y0)), p = y * W + xx, v = g[p] < mean - Math.max(7, mean * 0.06) ? 0 : 255, o = p * 4;
        d[o] = d[o + 1] = d[o + 2] = v;
      }
    }
    x.putImageData(im, 0, 0); return c;
  }
  // the amount is almost always the biggest number printed on a receipt: measure every number's height
  function bigAmount(data, H0, W0) {
    const lines = [], phone = H0 && W0 && H0 / W0 > 1.6, barY = phone ? H0 * 0.045 : -1;
    for (const b of (data && data.blocks) || []) for (const pa of b.paragraphs || []) for (const ln of pa.lines || []) lines.push(ln);
    const hs = [], nums = [];
    for (const ln of lines) {
      const lt = String(ln.text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const bad = /operaci|codigo|cod\.|celular|segur|cuenta|nro|n°|dni|ruc|cci|tarjeta|cliente|%|\d{1,2}:\d{2}|\d{1,2}\/\d{1,2}\/|(ene|feb|mar|abr|may|jun|jul|ago|set|sep|oct|nov|dic)\b|\b[ap]\.?\s?m\.?(\s|$)|\bhrs?\b|\bhoras?\b/.test(lt)
        || (phone && ln.bbox && ln.bbox.y1 < barY);       // the phone's status bar: the clock "9:10" is never the amount
      const ws = ln.words || [];
      for (let k = 0; k < ws.length; k++) {
        const w = ws[k], h = w.bbox ? w.bbox.y1 - w.bbox.y0 : 0; if (h > 0) hs.push(h);
        if (bad) continue;
        let t = String(w.text || "").replace(/[oO](?=\d)|(?<=\d)[oO]/g, "0");
        // a small "S/" glued to the big number ("S/20" read as "740") and small cents ("135⁵⁰"): measure each letter
        const sy = (w.symbols || []).filter((x) => x.bbox && x.text);
        let lead = false;
        if (sy.length >= 2) {
          const H = Math.max(...sy.map((x) => x.bbox.y1 - x.bbox.y0)), small = (x) => x.bbox.y1 - x.bbox.y0 < H * 0.62;
          let a = 0, z = sy.length; while (a < z && small(sy[a])) a++; while (z > a && small(sy[z - 1])) z--;
          if (a < z && (a > 0 || z < sy.length)) {
            const core = sy.slice(a, z).map((x) => x.text).join(""), tail = sy.slice(z).map((x) => x.text).join("").replace(/[^\d]/g, "");
            if (/^\d+$/.test(core)) { t = core + (tail.length === 2 ? "." + tail : ""); lead = a > 0; }
          }
        }
        t = t.replace(/[”“"'’`´]+$/, "");
        const pre = k > 0 ? String(ws[k - 1].text || "") : "";
        const m = t.match(/^(?:(s\/\.?|5\/|us\$|\$)?)(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d{1,6}(?:[.,]\d{1,2})?)$/i);
        if (!m || h <= 0) continue;
        let raw = m[2];
        const nx = ws[k + 1] && String(ws[k + 1].text || "");
        if (nx && /^\d{2}$/.test(nx) && !/[.,]/.test(raw)) raw += "." + nx;          // "45 50" (cents printed small)
        const sus = /^\d{4,7}$/.test(raw) && w.symbols && /[.,]?\d{2}$/.test(raw) && h > 0 && hs.length > 3 && h > [...hs].sort((a, b) => a - b)[hs.length >> 1] * 1.6;
        if (/^\d{5,}$/.test(raw) && !sus) continue;                                         // op numbers, phones
        const v = parseFloat(raw.replace(/,(?=\d{3}\b)/g, "").replace(",", "."));
        if (!(v > 0 && v < 1e6)) continue;
        const cur = /us\$|\$/i.test(m[1] || pre) && !/s/i.test(m[1] || "") ? "USD" : "PEN";
        nums.push({ sus, bbox: w.bbox, v: Math.round(v * 100) / 100, h, cur, clean: /^\d{1,3}(?:,\d{3})*\.\d{2}$|^\d{1,6}\.\d{2}$/.test(raw) && !lead, mark: !!(lead || m[1] || /^(s\/?\.?|s[\]jJ)]|5\/|us\$|\$)$/i.test(pre)) });
      }
    }
    if (!nums.length) return null;
    hs.sort((a, b) => a - b); const med = hs[Math.floor(hs.length / 2)] || 1;
    nums.sort((a, b) => b.h - a.h);
    const top = nums[0];
    top.others = nums.slice(1, 5).filter((n) => n.clean).map((n) => n.v);
    return top.h >= med * 1.45 || top.mark ? top : { v: null, others: nums.slice(0, 4).filter((n) => n.clean).map((n) => n.v) };
  }
  // read the big number again from its pixels: glyphs much shorter than the digits at the start are a small
  // "S/" (dropped), at the end small cents ("135⁵⁰"); only the digits are read, with a digits-only reader
  async function refineBig(w, src, bb) {
    const pad = Math.round((bb.y1 - bb.y0) * 0.25);
    const x0 = Math.max(0, bb.x0 - pad), y0 = Math.max(0, bb.y0 - pad), x1 = Math.min(src.width, bb.x1 + pad), y1 = Math.min(src.height, bb.y1 + pad);
    const W = x1 - x0, H = y1 - y0; if (W < 8 || H < 8) return null;
    const d = src.getContext("2d", { willReadFrequently: true }).getImageData(x0, y0, W, H).data;
    // background = the usual shade on the crop's border (white card, teal or purple screen); ink = clearly different
    const border = []; for (let x = 0; x < W; x++) { border.push(d[x * 4], d[((H - 1) * W + x) * 4]); } for (let y = 0; y < H; y++) { border.push(d[(y * W) * 4], d[(y * W + W - 1) * 4]); }
    border.sort((m, n) => m - n); const bg = border[Math.floor(border.length / 2)];
    const ink = (x, y) => Math.abs(d[(y * W + x) * 4] - bg) > 70;
    const segs = []; let cur = null;
    for (let x = 0; x < W; x++) {
      let top = -1, bot = -1; for (let y = 0; y < H; y++) if (ink(x, y)) { if (top < 0) top = y; bot = y; }
      if (top >= 0) { if (!cur) segs.push(cur = { a: x, b: x, top, bot }); else { cur.b = x; cur.top = Math.min(cur.top, top); cur.bot = Math.max(cur.bot, bot); } }
      else cur = null;
    }
    const big = segs.filter((g) => g.b - g.a >= 2); if (!big.length) return null;
    const Hmax = Math.max(...big.map((g) => g.bot - g.top)), baseBot = Math.max(...big.map((g) => g.bot));
    const isSmall = (g) => g.bot - g.top < Hmax * 0.6;
    let a = 0, z = big.length; while (a < z && isSmall(big[a])) a++; while (z > a && isSmall(big[z - 1])) z--;
    if (a >= z) return null;
    const readPart = async (from, to) => {
      const c = document.createElement("canvas"), ph = Math.round(Hmax * 0.3);
      c.width = to - from + ph * 2; c.height = H + ph * 2;
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(src, x0 + from, y0, to - from, H, ph, ph, to - from, H);
      if (bg < 128) { const im = x.getImageData(0, 0, c.width, c.height); for (let i = 0; i < im.data.length; i += 4) { const g = 255 - im.data[i]; im.data[i] = im.data[i + 1] = im.data[i + 2] = g; } x.putImageData(im, 0, 0); }
      await w.setParameters({ tessedit_pageseg_mode: "7", tessedit_char_whitelist: "0123456789.,S/$" });
      try { const r = await w.recognize(c); return String(r.data.text || "").replace(/\s/g, ""); }
      finally { await w.setParameters({ tessedit_pageseg_mode: "3", tessedit_char_whitelist: "" }); }
    };
    let core = await readPart(big[a].a, big[z - 1].b + 1), pre = false;
    core = core.replace(/[.,]+$/, "");
    // "S/30", "S/ 30", "$30", or the S read as a 5 or 9 before the slash ("5/30"): the mark goes, the digits stay
    { const m = core.match(/^(?:[S$]+\/?|\/|[59S]\/)\.?(?=\d)/i); if (m) { core = core.slice(m[0].length); pre = true; } }
    core = core.replace(/S/gi, "5");            // inside the number an S is a 5
    if (/[$\/]/.test(core)) return null;
    if (!/^\d{1,3}(?:[.,]?\d{3})*(?:[.,]\d{1,2})?$/.test(core)) return null;
    let cents = "";
    const tail = big.slice(z).filter((g) => g.bot < baseBot - (Hmax * 0.25) || isSmall(g));
    if (tail.length && !/[.,]\d{1,2}$/.test(core)) { const t = (await readPart(tail[0].a, tail[tail.length - 1].b + 1)).replace(/[^\d]/g, ""); if (/^\d{2}$/.test(t)) cents = t; }
    let v = core; if (/^\d{1,3}([.,]\d{3})+$/.test(v)) v = v.replace(/[.,]/g, ""); else v = v.replace(/,(?=\d{3}\b)/g, "").replace(",", ".");
    const n = parseFloat(v + (cents ? "." + cents : "")); return n > 0 && n < 1e6 ? { v: Math.round(n * 100) / 100, dropped: a > 0 || pre } : null;
  }
  const VKEYS = ["clase", "monto", "cur", "fecha", "hora", "op", "quien", "banco", "tipo"];
  const merge = (p, p2) => { if (p2.alts) p.alts = [...(p.alts || []), ...p2.alts]; for (const k of VKEYS) if ((p[k] == null || p[k] === "") && p2[k] != null && p2[k] !== "") p[k] = p2[k]; if (p2.banco && (p2.banco === "Yape" || p2.banco === "Plin") && p.cur === "USD" && !/us\$|usd|d[oó]lares/i.test(p.text || "")) p.cur = "PEN"; return p; };
  async function readVoucher(canvas, onProg) {
    ocrProg = onProg;
    try {
      const T0 = performance.now(), w = await ocrWorker(), T1 = performance.now(); let passes = 0, text = "", c1, r, F;
      const pasa = async (c, psm) => { passes++; if (psm) await w.setParameters({ tessedit_pageseg_mode: psm }); try { return await withTimeout(w.recognize(c), 90000, "la lectura tardó demasiado"); } finally { if (psm) await w.setParameters({ tessedit_pageseg_mode: "3" }); } };
      const vale = (x) => { let n = 0; for (const f of lineasDe(x.data)) for (const q of f.ws) if (q.confidence > 65 && /[\p{L}\d]{3}/u.test(q.text)) n += q.text.length; return n; };
      // 1. straighten: level the lines, and turn it if the photo is on its side or upside down
      let ang = 0; try { ang = inclinacion(canvas); } catch (e) {}
      if (Math.abs(ang) < 0.35) ang = 0;
      c1 = prepOcr(canvas, ang); r = await pasa(c1);
      if (Math.abs(ang) > 45 || r.data.confidence < 62 || vale(r) < 45) { const c2 = prepOcr(canvas, ang + 180), r2 = await pasa(c2), peso = (x) => { let n = 0; for (const f of lineasDe(x.data)) for (const q of f.ws) if (q.confidence > 84 && /\p{L}{4}/u.test(q.text)) n += q.text.length; return n; }; if (peso(r2) > peso(r) * 1.15) { c1 = c2; r = r2; ang += 180; } }
      F = lineasDe(r.data); text = F.map((f) => f.text).join("\n");
      // nothing written on it (a landscape, a selfie): do not insist nor make up an amount
      if (vale(r) < 12 && filasGrandes(c1).length === 0 || vale(r) < 12 && r.data.confidence < 35) { const r2 = await pasa(ocrBinary(canvas, false), "11"); if (vale(r2) < 14) { const p = parseVoucher(""); p.text = text; p.alts = []; window.__lastOcr = text; window.__ocrStat = { init: Math.round(T1 - T0), read: Math.round(performance.now() - T1), passes, ang }; return p; } }
      // 2. a history with several movements: hand back the whole list
      { let li = parseLista(F.map((f) => f.text)); if (!li && /movimientos|historial|actividad/i.test(text)) { const r2 = await pasa(c1, "11"), F2 = lineasDe(r2.data); li = parseLista(F2.map((f) => f.text)); if (li) { F = F2; text = F.map((f) => f.text).join("\n"); } }
        if (li) { for (const x of li) { const f = F[x.li], ws = f ? f.ws : []; let i = ws.length - 1; while (i > 0 && !/\d[.,]?\d{2}\W*$/.test(ws[i].text)) i--; if (!ws[i]) continue; let v = null; try { v = await releer(w, c1, ws[i].bbox); } catch (e) {} if (v != null && Math.abs(v - x.monto) > 0.004) { if (ws[i].text.replace(/\D/g, "").length === v.toFixed(2).replace(/\D/g, "").length) { x.alt = x.monto; x.monto = v; } x.dm = true; } }
          // a thin "-" before the amount is easy to miss: look for the stroke itself
          { const cx = c1.getContext("2d", { willReadFrequently: true }); for (const x of li) { if (x.signo) continue; const f = F[x.li], ws = f ? f.ws : []; let i = ws.length - 1; while (i > 0 && !/\d/.test(ws[i].text)) i--; if (!ws[i]) continue; const h = ws[i].bbox.y1 - ws[i].bbox.y0; while (i > 0 && /^\W*(s\W*|[5s]\/\.?|us\$|\$|\/)$/i.test(ws[i - 1].text)) i--; const b = ws[i].bbox, x0 = Math.max(0, Math.round(b.x0 - h * 1.5)), y0 = Math.round(b.y0 - h * 0.1), W = Math.round(b.x0 - x0 + h * 0.7), H = Math.round(h * 1.2); if (W < 8 || H < 6 || y0 < 0) continue;
            const d = cx.getImageData(x0, y0, W, H).data; let a = -1, z = -1, t = H, u = -1, n = 0; for (let q = 0; q < W; q++) { let c = 0, y1 = H, y2 = -1; for (let y = 0; y < H; y++) if (d[(y * W + q) * 4] < 150) { c++; y1 = Math.min(y1, y); y2 = y; } if (c && y2 - y1 < h * 0.3) { if (a < 0) a = q; z = q; t = Math.min(t, y1); u = Math.max(u, y2); n++; } else if (a >= 0) { if (n >= h * 0.22) break; a = -1; n = 0; t = H; u = -1; } }
            if (n >= h * 0.22 && n < h * 0.95 && u - t < h * 0.32 && (t + u) / 2 > H * 0.3 && (t + u) / 2 < H * 0.75) { x.tipo = "out"; x.signo = "out"; x.duda = false; } } }
          const p = parseVoucher(text); p.lista = li; p.text = text; window.__lastOcr = text; window.__ocrStat = { init: Math.round(T1 - T0), read: Math.round(performance.now() - T1), passes, ang }; return p; } }
      // 3. fields
      let p = parseVoucher(text); merge(p, parseVoucher(r.data.text || "")); p.text = text;
      let alts = [], big = null, otra = [], visto = null;
      const nota = (n) => (p.monto != null && Math.abs(n - p.monto) < 0.005);
      if (!p.clase) {
        const bigAll = bigAmount(r.data, c1.height, c1.width); big = bigAll && bigAll.bbox ? bigAll : null; if (bigAll) alts.push(...(bigAll.others || []));
        if (big) {
          let rb = null; try { rb = await refineBig(w, c1, big.bbox); } catch (e) {}
          if (rb) { if (rb.dropped || !big.clean || rb.v === big.v || big.v == null) { big.v = rb.v; if (rb.dropped) big.mark = true; } otra.push(rb.v); }
          else if (big.sus) big.v = null;
          if (big.v != null && !big.mark) { const sv = String(big.v), cv = p.candv || []; for (const k of [2, 1]) { const rest = parseFloat(sv.slice(k)); if (/^[59]/.test(sv) && sv.length > k && rest > 0 && cv.includes(rest) && p.monto === rest && !cv.includes(big.v)) { big.v = rest; big.mark = true; break; } } }
          if (big.v == null) big = null;
        }
        // the biggest number, found by its shape and read digit by digit
        try {
          for (const f of filasGrandes(c1)) {
            if (big && f.h < (big.bbox.y1 - big.bbox.y0) * 0.72) break;
            const pre = big && f.y0 < big.bbox.y1 && f.y1 > big.bbox.y0; if (pre && big.bbox.x1 > f.x0 && big.bbox.x0 < f.x1) { f.x0 = Math.min(f.x0, big.bbox.x0); f.x1 = Math.max(f.x1, big.bbox.x1); }
            const v = await releer(w, c1, f); if (v == null) continue; if (big && !pre && f.h < (big.bbox.y1 - big.bbox.y0) * 1.1) continue;
            if (/^\d{1,2}$/.test(String(v)) && f.x1 - f.x0 < f.h * 0.5) continue;                  // a lone mark, not an amount
            otra.push(v); visto = v;
            if (!big || !pre) big = { v, bbox: f, cur: "PEN", mark: true, clean: true }; else if (!big.clean || big.sus) { big.v = v; big.mark = true; }
            break;
          }
        } catch (e) {}
        // the amount printed biggest wins when the text also shows it as an amount; or when the text is a weak guess
        if (big && p.monto != null && big.v !== p.monto && ((p.candv || []).includes(big.v) || (p.mscore || 0) <= 1 || Math.round(big.v * 100) === p.monto && p.monto >= 100 || Math.floor(big.v) === p.monto && otra.includes(big.v))) { alts.push(p.monto); p.monto = big.v; p.big = true; }
        if (big && p.monto == null) { p.monto = big.v; if (!p.cur || p.cur === "USD" && big.cur === "PEN") p.cur = big.cur; p.big = true; }
      }
      // 4. something is missing: read again as loose text, then in pure black and white
      const falta = () => p.monto == null || (p.clase ? false : !p.op || !p.fecha) || !p.quien;
      const suma = async (c, psm) => { const x = await pasa(c, psm), G = lineasDe(x.data), t = G.map((f) => f.text).join("\n"), q = parseVoucher(t); if (q.monto != null) { otra.push(q.monto); alts.push(q.monto); } if (!p.clase && q.clase && p.monto == null) p.clase = q.clase; if (p.monto == null) { const b = q.clase ? null : bigAmount(x.data, c.height, c.width); if (b && b.v != null && q.monto == null) { q.monto = b.v; q.cur = b.cur; } if (q.monto != null) p.tarde = true; } if (p.clase && !q.clase) q.quien = ""; if (q.firme && !p.firme) { p.monto = q.monto; p.firme = true; } text += "\n" + t; merge(p, q); };
      if (falta()) await suma(c1, "11");
      if (falta() && (p.monto == null || !p.op && !p.clase || r.data.confidence < 60)) await suma(ocrBinary(c1, false), p.monto == null ? "11" : "3");
      if (p.monto == null) { await suma(ocrBinary(canvas, true), "11"); }
      if (p.monto == null && text.trim()) merge(p, parseVoucher(text));
      // 5. second opinion on the amount, reading only that number again
      if (p.monto != null && !p.firme) {
        const bbs = []; if (visto == null || !nota(visto)) for (const f of F) for (let i = 0; i < f.ws.length; i++) { const t = f.ws[i].text.replace(/[^\d.,]/g, ""), n = /\d/.test(t) ? numDe(t.replace(/^[.,]+/, "")) : null; if (n != null && (Math.abs(n - p.monto) < 0.005) && !/\d{1,2}:\d{2}/.test(f.ws[i].text)) bbs.push(f.ws[i].bbox); }
        bbs.sort((a, b) => (b.y1 - b.y0) - (a.y1 - a.y0));
        if (bbs[0]) { let n = null; try { n = await releer(w, c1, bbs[0]); } catch (e) {} if (n != null) { otra.push(n); if (!nota(n)) alts.unshift(n); } }
        else if (big) { let n = null; try { n = await releer(w, c1, big.bbox); } catch (e) {} if (n != null) { otra.push(n); if (!nota(n)) alts.push(n); } }
        const cta = {}, voto = (n, k) => { const s = n.toFixed(2); cta[s] = (cta[s] || 0) + k; };
        voto(p.monto, p.tarde ? 0.5 : 1); otra.forEach((n) => voto(n, 1));
        // a reading that is the start of a longer one was cut off: doubt it
        if (Object.keys(cta).some((a) => a !== p.monto.toFixed(2) && a.replace(".", "").startsWith(p.monto.toFixed(2).replace(/\.00$/, "").replace(".", "")) && Math.round(+a * 100) !== Math.round(p.monto * 100) && +a > p.monto * 1.0001 && p.monto > 9)) p.dudoso = true;
        // "45" next to "45.50", or "13550" next to "135.50", is the same number with its cents lost: it backs the complete one
        for (const a of Object.keys(cta)) for (const b of Object.keys(cta)) if (a !== b && !/\.00$/.test(b) && /\.00$/.test(a) && (Math.floor(+b) === +a || Math.round(+b * 100) === +a) && cta[b] >= 1) { cta[b] += cta[a] * 0.6; cta[a] *= 0.4; }
        const V = Object.entries(cta).sort((a, b) => b[1] - a[1]), yo = cta[p.monto.toFixed(2)];
        const cv = visto != null ? cta[visto.toFixed(2)] : 0; if (cv && cv >= V[0][1] - 0.01 && visto !== p.monto) { alts.unshift(p.monto); p.monto = visto; }
        else if (V[0][1] > yo) { alts.unshift(p.monto); p.monto = +V[0][0]; }
        if (V[0][1] < 2 || V[1] && V[1][1] > V[0][1] * 0.6) p.dudoso = true;
        alts.push(...V.slice(1).map((x) => +x[0]));
      }
      if (p.duda) p.dudoso = true;
      if (p.dudoso && p.monto != null && !p.banco && !p.op && !p.tipo && !p.clase && !p.fecha && !p.quien) { alts.unshift(p.monto); p.monto = null; p.dudoso = false; }
      if ((p.banco === "Yape" || p.banco === "Plin") && p.monto != null && !/us\$|usd|d[oó]lares/i.test(text)) p.cur = "PEN";
      const al = p.firme ? [] : [...alts, ...(p.alts || [])];
      p.alts = [...new Set(al.filter((v) => v > 0 && v < 1e6).map((v) => Math.round(v * 100) / 100))].filter((v) => v !== p.monto).slice(0, 4);
      p.text = text; window.__lastOcr = text; window.__ocrStat = { init: Math.round(T1 - T0), read: Math.round(performance.now() - T1), passes, ang: Math.round(ang * 10) / 10, conf: r.data.confidence, otra }; return p;
    } finally { ocrProg = null; ocrRelease(); }
  }
  // quick look used by "Enviar al chat": is this photo a payment receipt?
  const ocrPeek = new WeakMap();
  function peekVoucher(file) {
    if (!ocrPeek.has(file) && pdfText.has(file)) { const t = pdfText.get(file), p = parseVoucher(t); if (p.monto != null) { p.text = t; p.pdf = true; ocrPeek.set(file, Promise.resolve(p)); } }
    if (!ocrPeek.has(file)) ocrPeek.set(file, preparePhoto(file).then((ph) => readVoucher(ph.ocr, null)).catch(() => null));
    return ocrPeek.get(file);
  }

  // ---------- queue of images to review (camera button, "Voucher" chip, paste, drag, shared from Yape/Plin) ----------
  let vQueue = [], vBusy = false, vTotal = 0, vAttach = null, vDone = 0;
  const vInput = () => $("vFile");
  function pickVouchers(attachId) {
    vAttach = attachId || null;
    if (!attachId) ocrWarm();
    const i = vInput(); i.multiple = !attachId; i.value = ""; i.click();
  }
  // what people actually upload: photos, screenshots, files with no type (some file managers), and bank PDFs
  const isPdf = (f) => f && (/pdf/i.test(f.type || "") || /\.pdf$/i.test(f.name || ""));
  const isImg = (f) => f && (/^image\//.test(f.type || "") || (!f.type && /\.(jpe?g|png|webp|gif|bmp)$/i.test(f.name || "")));
  const pdfText = new WeakMap();
  // Android often sends shared photos as "application/octet-stream" or with no name: the first bytes tell what it is
  const OK_IMG = /^image\/(jpeg|jpg|png|webp|gif|bmp)$/i;
  const needsNorm = (fs) => [...fs].some((f) => f && !(OK_IMG.test(f.type || "")));
  async function sniff(f) {
    try {
      const b = new Uint8Array(await f.slice(0, 16).arrayBuffer()), s = String.fromCharCode(...b), h = [...b.slice(0, 4)].map((x) => x.toString(16).padStart(2, "0")).join("");
      if (h.startsWith("ffd8ff")) return "image/jpeg";
      if (h === "89504e47") return "image/png";
      if (s.startsWith("%PDF")) return "application/pdf";
      if (s.startsWith("RIFF") && s.slice(8, 12) === "WEBP") return "image/webp";
      if (s.startsWith("GIF8")) return "image/gif";
      if (/ftyp(heic|heix|hevc|mif1|msf1|avif)/.test(s)) return "image/heic";
    } catch (e) {}
    return "";
  }
  async function pdfToImage(f) {
    if (!window.pdfjsLib) await loadScript("lib/pdf/pdf.min.js").catch(() => loadScript("https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js"));
    const lib = window.pdfjsLib; if (!lib) throw new Error("no pude abrir el PDF");
    lib.GlobalWorkerOptions.workerSrc = absUrl("lib/pdf/pdf.worker.min.js");
    const doc = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
    const page = await doc.getPage(1);
    const tc = await page.getTextContent();
    // rebuild lines from the PDF's own text (exact, no OCR needed)
    const rows = []; for (const it of tc.items) { if (!it.str || !it.str.trim()) continue; const y = Math.round(it.transform[5]); let r = rows.find((x) => Math.abs(x.y - y) < 4); if (!r) rows.push(r = { y, parts: [] }); r.parts.push([it.transform[4], it.str]); }
    const text = rows.sort((a, b) => b.y - a.y).map((r) => r.parts.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(" ")).join("\n");
    const v0 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: Math.min(3, 1400 / v0.width) });
    const c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: x, viewport: vp }).promise;
    try { doc.destroy(); } catch (e) {}
    const blob = await new Promise((res) => c.toBlob(res, "image/jpeg", 0.9));
    const out = new File([blob], String(f.name || "voucher").replace(/\.pdf$/i, "") + ".jpg", { type: "image/jpeg" });
    if (text.trim()) pdfText.set(out, text);
    return out;
  }
  async function normFiles(fs) {
    const out = [];
    for (const f of fs) {
      if (!f) continue;
      try {
        if (OK_IMG.test(f.type || "")) { out.push(f); continue; }
        const t = isPdf(f) ? "application/pdf" : (await sniff(f)) || (isImg(f) ? (/png$/i.test(f.name || "") ? "image/png" : "image/jpeg") : "");
        const nm = String(f.name || "voucher").replace(/\.[a-z0-9]{2,5}$/i, "");
        if (t === "application/pdf") out.push(await pdfToImage(f.type ? f : new File([f], nm + ".pdf", { type: t })));
        else if (OK_IMG.test(t)) out.push(new File([f], nm + "." + t.split("/")[1].replace("jpeg", "jpg"), { type: t }));
        else if (t === "image/heic") {
          // some phones save HEIC: try the browser, else say how to fix it
          try { const bm = await createImageBitmap(f); const c = document.createElement("canvas"); c.width = bm.width; c.height = bm.height; c.getContext("2d").drawImage(bm, 0, 0); const bl = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.9)); out.push(new File([bl], nm + ".jpg", { type: "image/jpeg" })); }
          catch (e) { say(`“${esc(f.name || "La foto")}” está en formato HEIC y este navegador no lo abre. Toma una <b>captura de pantalla</b> del voucher y compártela, o en la cámara elige formato JPG.`); }
        }
        else if (!/^text\/|json/i.test(f.type || "")) say(`“${esc(f.name || "Ese archivo")}” no es una foto ni un PDF. Comparte la imagen o la captura del voucher.`);
      } catch (e) { say(`No pude abrir “${esc(f.name || "el archivo")}” (${esc(e.message || "error")}).`); }
    }
    return out;
  }
  // the same voucher goes to WhatsApp (or anywhere) from here: one share instead of two
  const canShareImg = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(["x"], { type: "image/jpeg" })], "v.jpg", { type: "image/jpeg" })] })); } catch (e) { return false; } };
  const waFwd = () => { try { return localStorage.getItem("caja-wa-fwd") !== "0"; } catch (e) { return true; } };
  function shareImg(blob, name) {
    try {
      const f = new File([blob], (name || "voucher") + ".jpg", { type: blob.type || "image/jpeg" });
      window.__cajaExt = Date.now();                     // leaving to WhatsApp is not "leaving CAJA": no PIN on the way back
      navigator.share({ files: [f] }).catch((e) => { if (e && e.name !== "AbortError") toast("No se pudo abrir Compartir. La foto quedó guardada en el movimiento."); });
    } catch (e) {}
  }
  function queueVouchers(files, from) {
    if (needsNorm(files)) return normFiles([...files]).then((fs) => { if (fs.length) queueVouchers(fs, from); else vAttach = null; });
    const imgs = [...files].filter((f) => f && /^image\//.test(f.type || ""));
    if (!imgs.length) { if (files.length) say("Ese archivo no es una imagen ni un PDF. Sube la foto, captura o PDF del voucher."); return; }
    if (!store) return void setTimeout(() => queueVouchers(imgs, from), 300);     // opened by "Compartir": wait for the data
    if (vAttach) { const id = vAttach; vAttach = null; return attachVoucher(id, imgs[0]); }
    const room = 10 - vQueue.length;
    if (room <= 0) return say("Ya tienes 10 vouchers en espera. Termina de revisarlos y luego sube más.");
    if (imgs.length > room) say(`Tomé ${room} de ${imgs.length} imágenes: puedo revisar hasta 10 a la vez.`);
    vQueue.push(...imgs.slice(0, room)); vTotal = vBusy ? vTotal + Math.min(room, imgs.length) : vQueue.length; if (!vBusy) vDone = 0;
    buzz(10); void from;
    if (!vBusy) nextVoucher();
  }
  async function nextVoucher() {
    const f = vQueue.shift();
    if (!f) { vBusy = false; vTotal = 0; return; }
    vBusy = true; vDone++;
    let ph = null;
    try { ph = await preparePhoto(f); } catch (e) { say(`No pude abrir una imagen (${esc(e.message || "error")}). Sigo con las demás.`); return nextVoucher(); }
    reviewSheet(ph, f.name || "", pdfText.has(f) ? peekVoucher(f) : ocrPeek.get(f));
  }

  function guessAccount(p) {
    if (p.banco) { const b = norm(p.banco); const a = cuentas.find((c) => norm(c.nombre).includes(b) || (b === "bcp" && /credito/.test(norm(c.nombre)))); if (a) return a.id; }
    if (p.cur) { const s = sel !== "all" && acc(sel) && accCur(sel) === p.cur ? sel : null; if (s) return s; const a = cuentas.find((c) => c.moneda === p.cur); if (a) return a.id; }
    return sel !== "all" && acc(sel) ? sel : (cuentas[0] || {}).id;
  }
  const allMovs = () => { const out = []; for (const [id, d] of Object.entries({ ...data, [activo]: { movs } })) for (const m of d.movs || []) out.push({ ...m, _libro: id }); return out; };
  const findOp = (op, except) => (op ? allMovs().find((m) => m.op && m.op === op && m.id !== except) : null);
  const toLocalInput = (t) => { const d = new Date(t - new Date(t).getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };
  // names already used in movements ("Yape a Juan Pérez", "Plin de Rosa"…), newest first, for suggestions
  const QUIEN_RX = /^(?:yape|plin|bcp|interbank|bbva|scotiabank|voucher|transferencia|pago)\s+(?:a|de)\s+(.{3,50})$/i;
  function knownQuien() {
    const seen = new Map();
    for (const m of allMovs().sort((a, b) => b.ts - a.ts)) { const x = String(m.desc || "").match(QUIEN_RX); if (x) { const k = norm(x[1]); if (!seen.has(k)) seen.set(k, { n: x[1], cat: m.cat, tipo: m.tipo }); } }
    return [...seen.values()];
  }
  const lastCatFor = (q, tipo) => { if (!q) return null; const k = norm(q); const hit = knownQuien().find((x) => norm(x.n) === k && x.tipo === tipo); return hit ? hit.cat : null; };
  function defaultDesc(p, tipo) {
    const app = p.banco || "Voucher";
    if (p.clase) return (p.quien ? `${p.clase === "recibo" ? "Recibo" : "Compra en"} ${p.quien}` : p.clase === "recibo" ? "Pago de recibo" : "Compra").slice(0, 60);
    if (p.quien) return `${app} ${tipo === "in" ? "de" : "a"} ${p.quien}`.slice(0, 60);
    return tipo === "in" ? `${app} recibido` : `Pago con ${app}`;
  }

  // ---------- captura con varios movimientos: se eligen y se registran de una vez ----------
  function listaSheet(ph, p, finish, single) {
    let L = p.lista.map((x) => ({ ...x, desc: cap(x.quien || (x.tipo === "in" ? "Ingreso" : "Gasto")).slice(0, 60) }));
    // the list is newest first on every app: without a time, keep that order inside the day
    L.forEach((x, i) => { x.ts = Math.min(x.fecha || Date.now(), Date.now()) - (x.fecha && new Date(x.fecha).getHours() + ':' + new Date(x.fecha).getMinutes() !== '12:0' ? 0 : i * 1000); x.sinF = !x.fecha; });
    const g = guessAccount(p), usd = L.some((x) => x.cur === "USD"); void usd;
    const rep = (x, cta) => allMovs().some((m) => dayK(m.ts) === dayK(x.ts) && (Math.abs(m.monto - x.monto) < 0.005 || m.orig && Math.abs(m.orig.monto - x.monto) < 0.005) && (m.tipo === x.tipo || m.tipo === "tr") && (m.cuenta === cta || m.desde === cta || m.hacia === cta || m._libro !== activo));
    $("sheet").dataset.kind = ""; $("sheetTitle").textContent = "Encontré varios movimientos";
    const u = URL.createObjectURL(ph.thumb);
    $("sheetBody").innerHTML = `<div class="ed-form vl">
      <div class="v-top"><button type="button" class="v-prev" id="vlPrev" aria-label="Ver la captura grande"><img src="${u}" alt="Captura"></button><div class="v-read ok"><b>${p.banco ? esc(p.banco) + " · " : ""}Leí ${L.length} movimientos</b><small>Desmarca los que no quieras. Toca el monto para corregirlo y el signo para cambiar entre gasto e ingreso.</small></div></div>
      <label${cuentas.length < 2 ? ` class="v-one"${cuentas.length ? "" : ` style="display:none"`}` : ""}>Cuenta<select class="ed-in" id="vlCta">${cuentas.map((c) => `<option value="${esc(c.id)}"${c.id === g ? " selected" : ""}>${esc(c.nombre)} (${c.moneda === "USD" ? "US$" : "S/"})</option>`).join("")}</select></label>
      <div class="vl-l" id="vlL"></div><p class="sheet-note" id="vlS" aria-live="polite"></p>
      <div class="opts row"><button class="opt" type="button" id="vlNo">Cancelar</button><button class="opt primary" type="button" id="vlGo">Registrar</button></div>
      <button type="button" class="linkish v-chat" id="vlUno">Es un solo voucher: llenarlo a mano</button></div>`;
    const cta = () => $("vlCta").value || (cuentas[0] || {}).id;
    const suma = () => {
      const S = L.filter((x) => x.on && x.monto > 0), t = (k) => S.filter((x) => x.tipo === k).reduce((n, x) => n + (inSoles(x.monto, x.cur) || 0), 0), du = S.filter((x) => x.dm || x.duda || x.sinF).length;
      $("vlS").innerHTML = `${S.length} marcado${S.length === 1 ? "" : "s"}: salen <b>${esc(fmt(t("out")))}</b>, entran <b>${esc(fmt(t("in")))}</b>.${du ? ` Revisa ${du === 1 ? "el que tiene" : `los ${du} que tienen`} aviso.` : ""}`;
      $("vlGo").disabled = !S.length; $("vlGo").textContent = S.length ? `Registrar ${S.length}` : "Registrar";
    };
    const pinta = () => {
      $("vlL").innerHTML = L.map((x, i) => `<div class="vl-r${x.on ? "" : " off"}"><input type="checkbox" data-vl="${i}"${x.on ? " checked" : ""} aria-label="Registrar ${esc(x.desc)}"><div class="vl-t"><input class="vl-d" data-vld="${i}" value="${esc(x.desc)}" maxlength="60" aria-label="Descripción"><small>${x.sinF ? "Sin fecha, uso hoy" : esc(new Date(x.ts).toLocaleDateString("es-PE", { day: "numeric", month: "short" }))}${x.ya ? " · <em>parece que ya está registrado</em>" : ""}${x.dm ? " · <em>confirma el monto</em>" : x.duda ? " · <em>confirma si es gasto</em>" : ""}</small></div><button type="button" class="vl-s ${x.tipo}" data-vls="${i}" aria-label="${x.tipo === "in" ? "Ingreso, cambiar a gasto" : "Gasto, cambiar a ingreso"}">${x.tipo === "in" ? "+" : "−"}</button><input class="vl-m${x.dm ? " need" : ""}" data-vlm="${i}" type="number" inputmode="decimal" step="0.01" min="0.01" value="${x.monto.toFixed(2)}" aria-label="Monto en ${x.cur === "USD" ? "dólares" : "soles"}"></div>`).join(""); suma();
    };
    const marca = () => { L.forEach((x) => { x.ya = rep(x, cta()); if (!x.tocado) x.on = !x.ya; }); };
    marca(); pinta();
    $("vlCta").onchange = () => { marca(); pinta(); };
    $("vlL").onchange = (e) => { const d = e.target.dataset; if (d.vl != null) { const x = L[+d.vl]; x.on = e.target.checked; x.tocado = true; e.target.closest(".vl-r").classList.toggle("off", !x.on); suma(); } };
    $("vlL").oninput = (e) => { const d = e.target.dataset; if (d.vlm != null) { const x = L[+d.vlm]; x.monto = Math.round(parseFloat(String(e.target.value).replace(",", ".")) * 100) / 100 || 0; x.dm = false; e.target.classList.remove("need"); suma(); } if (d.vld != null) L[+d.vld].desc = e.target.value; };
    $("vlL").onclick = (e) => { const b = e.target.closest("[data-vls]"); if (!b) return; const x = L[+b.dataset.vls]; x.tipo = x.tipo === "in" ? "out" : "in"; x.duda = false; buzz(8); marca(); pinta(); };
    $("vlPrev").onclick = () => viewPhoto(URL.createObjectURL(ph.full), `captura-${Date.now()}.jpg`, true);
    $("vlNo").onclick = () => { URL.revokeObjectURL(u); finish(); };
    $("vlUno").onclick = () => { URL.revokeObjectURL(u); single(); };
    $("vlGo").onclick = async () => {
      const b = $("vlGo"); if (b.disabled) return; b.disabled = true; b.textContent = "Guardando…";
      if (!cuentas.length) await ensureDefault();
      const id = acc(cta()) ? cta() : cuentas[0].id, ac = accCur(id), ids = []; let mal = 0;
      for (const x of L.filter((q) => q.on && q.monto > 0).reverse()) {
        let monto = x.monto, orig = null; if (x.cur !== ac) { const v = convert(monto, x.cur, ac); if (v == null) { mal++; continue; } orig = { monto, moneda: x.cur, tc: rate() }; monto = Math.round(v * 100) / 100; }
        const desc = cap(x.desc.trim()) || (x.tipo === "in" ? "Ingreso" : "Gasto"), c0 = catOf(desc, x.tipo), cat = x.tipo === "in" ? "Ingreso" : c0 === "Ingreso" ? "Otros" : c0;
        try { ids.push(await store.add({ ts: x.ts, tipo: x.tipo, monto, orig, desc, cat, texto: `🧾 ${desc} · ${fmt(x.monto, x.cur)}`, cuenta: id })); } catch (e) { mal++; }
      }
      URL.revokeObjectURL(u); finish(); buzz(15); const ok = ids.filter(Boolean);
      if (ok.length) { toast(`Registré ${ok.length} movimiento${ok.length === 1 ? "" : "s"}`, async () => { for (const k of ok) await store.remove(k); }); say(`Registré <b>${ok.length}</b> movimiento${ok.length === 1 ? "" : "s"} de tu captura. ${esc(accName(id))} queda en <b>${esc(fmt(balances()[id] || 0, ac))}</b>.${mal ? ` No pude con ${mal}: revisa el tipo de cambio.` : ""}`); }
      else say("No registré nada. Si la captura está en otra moneda, pon primero el tipo de cambio.");
    };
  }

  function reviewSheet(ph, name, pre) {
    clearTimeout(sheetT);
    const thumbUrl = URL.createObjectURL(ph.thumb);
    let p = { monto: null, cur: null, fecha: null, op: "", quien: "", banco: "", tipo: null }, dupOk = false, done = false;
    const catList = [...new Set([...CATS.map((c) => c.n), "Otros"])];
    const count = vTotal > 1 ? `<span class="v-count">${vDone} de ${vTotal}</span>` : "";
    $("sheet").dataset.kind = ""; $("sheetTitle").innerHTML = `Revisa el voucher ${count}`;
    $("sheetBody").innerHTML = `<div class="ed-form v-form">
      <div class="v-top"><button type="button" class="v-prev" id="vPrev" aria-label="Ver la foto grande"><img src="${thumbUrl}" alt="Voucher"></button>
        <div class="v-read" id="vRead"><b>Leyendo el voucher…</b><div class="v-bar"><i id="vBarI"></i></div><small id="vReadTxt">La primera vez descarga el lector (unos 6 MB); luego funciona sin internet.</small></div></div>
      <div class="ed-seg v-tipo" id="vTipo" role="group" aria-label="Tipo"><button type="button" data-v="out" aria-pressed="true"><b>−</b> Gasto <small>resta</small></button><button type="button" data-v="in" aria-pressed="false"><b>+</b> Ingreso <small>suma</small></button></div>
      <div class="v-row2"><label>Monto<input class="ed-in v-amt" id="vMonto" type="number" inputmode="decimal" step="0.01" min="0.01" placeholder="0.00"></label>
        <label>Moneda<select class="ed-in" id="vCur"><option value="PEN">S/ soles</option><option value="USD">US$ dólares</option></select></label></div>
      <div class="v-alts" id="vAlts" hidden></div>
      <label><span id="vQuienL">¿A quién le pagaste?</span><input class="ed-in v-quien" id="vQuien" maxlength="50" list="vQuienList" autocomplete="off" placeholder="Persona, empresa o comercio"><datalist id="vQuienList">${knownQuien().slice(0, 60).map((x) => `<option value="${esc(x.n)}">`).join("")}</datalist></label>
      <label${cuentas.length < 2 ? ` class="v-one"` : ""}>Cuenta<select class="ed-in" id="vCuenta">${cuentas.map((c) => `<option value="${esc(c.id)}">${esc(c.nombre)} (${c.moneda === "USD" ? "US$" : "S/"})</option>`).join("")}</select></label>
      <div class="v-bal" id="vBal"></div>
      <div class="v-dup" id="vDup" hidden></div>
      <details class="v-more" id="vMore"><summary><span>Más detalles</span><small id="vMoreS"></small></summary>
        <label>Descripción<input class="ed-in" id="vDesc" maxlength="60" placeholder="Ej: Yape a Juan Pérez"></label>
        <div class="v-row2"><label>Categoría<select class="ed-in" id="vCat">${["Ingreso", ...catList.filter((c) => c !== "Ingreso")].map((c) => `<option>${esc(c)}</option>`).join("")}</select></label>
          <label>N° de operación<input class="ed-in" id="vOp" inputmode="numeric" maxlength="30" placeholder="Opcional"></label></div>
        <label>Fecha y hora<input class="ed-in" id="vFecha" type="datetime-local" max="${toLocalInput(Date.now())}" value="${toLocalInput(Date.now())}"></label>
      </details>
      <button type="button" class="linkish v-chat" id="vChat">No es un voucher: enviarla al chat como foto</button>
      <p class="sheet-note" id="vMsg"></p>
      <div class="v-foot">${canShareImg() ? `<label class="v-wa"><input type="checkbox" id="vWa" ${waFwd() ? "checked" : ""}><span class="v-wa-i">${svgI("wa", 2)}</span><span><b>Enviar también por WhatsApp</b><small>Al registrar se abre Compartir con esta foto: eliges el chat y listo.</small></span></label>` : ""}
      <div class="opts row v-btns"><button class="opt" type="button" id="vSkip">${vQueue.length ? "Omitir este" : "Cancelar"}</button><button class="opt primary" type="button" id="vSave">Registrar</button></div></div></div>`;
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
    const tipo = () => $("vTipo").querySelector('[aria-pressed="true"]').dataset.v;
    const setTipo = (v) => { $("vTipo").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === v))); };
    let descTouched = false, catTouched = false;
    const quienLbl = () => { $("vQuienL").textContent = tipo() === "in" ? "¿Quién te pagó?" : "¿A quién le pagaste?"; };
    const autoCat = () => { if (catTouched) return; const prev = tipo() === "out" && lastCatFor($("vQuien").value.trim(), "out"); if (prev && prev !== "Otros" && catList.includes(prev)) { $("vCat").value = prev; return; } $("vCat").value = tipo() === "in" ? "Ingreso" : (() => { const c = catOf($("vDesc").value || "", "out"); return c === "Ingreso" ? "Otros" : c; })(); };
    const upd = () => {
      const m = Math.round(parseFloat(String($("vMonto").value).replace(",", ".")) * 100) / 100, cur = $("vCur").value, id = $("vCuenta").value;
      const a = acc(id), ac = accCur(id), now = (balances()[id] || 0);
      let line = "";
      if (!a) line = `<span class="warn">Primero crea una cuenta.</span>`;
      else if (!(m > 0)) line = `Saldo actual <b>${esc(fmt(now, ac))}</b>`;
      else {
        const v = cur === ac ? m : convert(m, cur, ac);
        if (v == null) line = `Saldo actual <b>${esc(fmt(now, ac))}</b> · <span class="warn">para pasar ${cur === "USD" ? "dólares a soles" : "soles a dólares"} pon el tipo de cambio (escribe “tc 3.75”).</span>`;
        else { const after = now + (tipo() === "in" ? v : -v); line = `<span class="vb_"><small>Tienes</small><b>${esc(fmt(now, ac))}</b></span><span class="v-arrow">→</span><span class="vb_"><small>${tipo() === "in" ? "Tendrás" : "Te queda"}</small><b class="${after < 0 || (tipo() === "out" && minOf(id) > 0 && after < minOf(id)) ? "neg" : ""}">${esc(fmt(after, ac))}</b></span>${tipo() === "out" && minOf(id) > 0 && after < minOf(id) ? `<small class="warn">Queda bajo tu mínimo de ${esc(fmt(minOf(id), ac))}</small>` : ""}${cur !== ac ? `<small>${esc(fmt(m, cur))} = ${esc(fmt(v, ac))} · TC ${esc(rate().toFixed(3))}</small>` : ""}`; }
      }
      $("vBal").innerHTML = (a && m > 0 ? `<span class="v-eff ${tipo()}">${tipo() === "in" ? "Suma a" : "Resta de"} ${esc(accName(id))}</span>` : "") + line;
      try { const fd = $("vFecha").value ? new Date($("vFecha").value) : null; $("vMoreS").textContent = [$("vCat").value, fd && fd.getTime() > 0 ? fd.toLocaleDateString("es-PE", { day: "numeric", month: "short" }) : "", $("vOp").value.trim() ? "Op. " + $("vOp").value.trim() : ""].filter(Boolean).join(" · "); } catch (e) {}
      const op = $("vOp").value.trim(), dup = findOp(op);
      $("vDup").hidden = !dup;
      if (dup) $("vDup").innerHTML = `⚠ <b>Ya registraste esta operación</b> (${esc(dup.desc || "movimiento")}, ${esc(fmt(dup.monto, accCur(dup.cuenta || dup.desde)))}, ${esc(new Date(dup.ts).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" }))}${dup._libro !== activo ? ` · en el recuento ${esc((libro(dup._libro) || {}).nombre || "")}` : ""}).`;
      if (!dup) dupOk = false;
      $("vSave").textContent = dup && !dupOk ? "Registrar igual" : ($("vWa") && $("vWa").checked ? "Registrar y enviar" : "Registrar");
      $("vSave").classList.toggle("warn", !!dup);
    };
    $("vTipo").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; setTipo(b.dataset.v); if (!descTouched && (p.quien || p.banco)) $("vDesc").value = defaultDesc(p, tipo()); quienLbl(); autoCat(); upd(); };
    $("sheetBody").addEventListener("input", (e) => { if (e.target && e.target.classList) e.target.classList.remove("need"); }, true);
    $("vQuien").addEventListener("input", () => { p.quien = $("vQuien").value.trim(); $("vQuien").classList.remove("got"); if (!descTouched) $("vDesc").value = defaultDesc(p, tipo()); autoCat(); upd(); });
    $("vDesc").addEventListener("input", () => { descTouched = true; autoCat(); });
    $("vCat").addEventListener("change", () => { catTouched = true; upd(); });
    $("vFecha").addEventListener("change", () => upd());
    ["vMonto", "vCur", "vCuenta", "vOp"].forEach((k) => $(k).addEventListener("input", upd));
    $("vCuenta").addEventListener("change", () => { upd(); });
    $("vPrev").onclick = () => viewPhoto(URL.createObjectURL(ph.full), `voucher-${Date.now()}.jpg`, true);
    autoCat(); upd();
    const finish = () => { done = true; URL.revokeObjectURL(thumbUrl); closeSheet(); setTimeout(nextVoucher, 260); };
    $("vSkip").onclick = () => { if (!vQueue.length) { vQueue = []; } finish();  };
    // shared something that isn't a receipt (a photo for the group): keep it in the chat, no movement
    $("vChat").onclick = async () => {
      const b = $("vChat"); if (b.disabled) return; b.disabled = true;
      const key = "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      try {
        await fotoPut(key, { blob: ph.full, thumb: ph.thumb, w: ph.w, h: ph.h, ts: Date.now(), name: String(name || "").slice(0, 80) });
        await store.addNota({ id: "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts: Date.now(), texto: "", fotos: [key], ...(acc(sel) ? { cuenta: sel } : {}) });
        buzz(12); finish();
      } catch (e) { b.disabled = false; $("vMsg").textContent = "No se pudo enviar. Intenta de nuevo."; }
    };
    // read it
    const prog = (st, pr) => { if (done || !$("vBarI")) return; $("vBarI").style.width = Math.round((/recogn/.test(st) ? 0.35 + pr * 0.65 : pr * 0.35) * 100) + "%"; $("vReadTxt").textContent = /recogn/.test(st) ? "Buscando monto, fecha y operación…" : /load|init/.test(st) ? "Preparando el lector…" : $("vReadTxt").textContent; };
    (pre ? pre.then((r) => r || readVoucher(ph.ocr, prog)) : readVoucher(ph.ocr, prog))
      .then((r) => {
        if (done || !$("vRead")) return; if (r.lista && r.lista.length > 1) { done = true; URL.revokeObjectURL(thumbUrl); return listaSheet(ph, r, () => { closeSheet(); setTimeout(nextVoucher, 260); }, () => reviewSheet(ph, name, Promise.resolve({ ...r, lista: null, monto: null, quien: "", op: "", fecha: null }))); }
        p = r;
        const got = [p.monto != null && "monto", p.fecha && "fecha", p.op && "operación", p.quien && (p.tipo === "in" ? "quién te pagó" : "a quién")].filter(Boolean);
        $("vRead").innerHTML = got.length ? `<b>${p.banco ? esc(p.banco) + " · " : ""}Leí: ${esc(got.join(", "))}</b><small>${p.dudoso ? "⚠ No estoy seguro del monto: <b>confírmalo con la foto</b> antes de registrar." : `${p.fecha ? "" : p.clase === "recibo" ? "Es un recibo: puse la fecha de hoy. " : "No vi la fecha: puse hoy. "}Revisa antes de registrar.`}</small>` : `<b>No pude leer este voucher</b><small>Completa los datos a mano. Una foto más nítida y derecha ayuda.</small>`;
        $("vRead").classList.add(got.length ? "ok" : "bad");
        ($("vRead").closest(".v-top") || $("vRead")).insertAdjacentHTML("afterend", `<details class="v-raw"><summary>Ver lo que leyó${p.pdf ? " del PDF" : ""}</summary><pre>${esc(String(p.text || "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 3000) || "(no encontró texto)")}</pre><button type="button" class="linkish" data-copyraw="1">Copiar texto</button></details>`);
        const cr = document.querySelector("[data-copyraw]"); if (cr) cr.onclick = () => { try { navigator.clipboard.writeText(String(p.text || "")); cr.textContent = "Copiado ✓"; } catch (e) {} };
        if (p.tipo) setTipo(p.tipo);
        quienLbl();
        const mark = (id, ok) => $(id).classList.toggle("got", !!ok);
        if (p.quien && !$("vQuien").value) { $("vQuien").value = p.quien; mark("vQuien", 1); }
        if (p.monto != null && !$("vMonto").value) { $("vMonto").value = p.monto.toFixed(2); if (p.dudoso) $("vMonto").classList.add("need"); else mark("vMonto", 1); } else if (p.monto == null) { $("vMonto").classList.add("need"); setTimeout(() => { try { $("vMonto").focus(); } catch (e) {} }, 350); }
        if (!p.quien) $("vQuien").classList.add("need");
        if (p.cur) $("vCur").value = p.cur;
        if (p.alts && p.alts.length) {
          $("vAlts").innerHTML = `<span>${p.monto == null ? "¿Es alguno de estos?" : "¿No es ese monto? Toca el correcto:"}</span>` + p.alts.map((v) => `<button type="button" class="v-alt" data-alt="${v}">${esc(fmt(v, $("vCur").value))}</button>`).join("");
          $("vAlts").hidden = false;
          $("vAlts").onclick = (e) => { const b = e.target.closest("[data-alt]"); if (!b) return; const old = $("vMonto").value; $("vMonto").value = (+b.dataset.alt).toFixed(2); $("vMonto").classList.remove("need"); mark("vMonto", 1); if (old && +old > 0 && old !== b.dataset.alt) { b.dataset.alt = old; b.textContent = fmt(+old, $("vCur").value); } else b.remove(); buzz(8); upd(); };
        }
        const g = guessAccount(p); if (g && !$("vCuenta").dataset.touched) $("vCuenta").value = g;
        if (!descTouched) $("vDesc").value = defaultDesc(p, tipo());
        if (p.fecha) { $("vFecha").value = toLocalInput(Math.min(p.fecha, Date.now())); mark("vFecha", 1); }
        if (p.op && !$("vOp").value) { $("vOp").value = p.op; mark("vOp", 1); }
        autoCat(); upd();
      })
      .catch((e) => { if (done || !$("vRead")) return; $("vRead").classList.add("bad"); $("vRead").innerHTML = `<b>El lector no pudo leer esta foto</b><small>${navigator.onLine === false ? "Sin internet la primera vez no se puede descargar. " : ""}Completa los datos a mano; la foto se guarda igual.${(e && e.message) || ocrLastErr ? `<br><i class="v-err">Detalle: ${esc(String((e && e.message) || ocrLastErr).slice(0, 140))}</i>` : ""}</small>`; if (!descTouched) $("vDesc").value = "Voucher"; });
    $("vCuenta").addEventListener("change", () => { $("vCuenta").dataset.touched = "1"; });
    if ($("vWa")) $("vWa").addEventListener("change", () => { try { localStorage.setItem("caja-wa-fwd", $("vWa").checked ? "1" : "0"); } catch (e) {} upd(); });
    $("vSave").onclick = async () => {
      if (!cuentas.length) await ensureDefault();
      const monto = Math.round(parseFloat(String($("vMonto").value).replace(",", ".")) * 100) / 100, cur = $("vCur").value, cuenta = $("vCuenta").value || (cuentas[0] || {}).id;
      if (!(monto > 0)) { $("vMsg").textContent = "Escribe el monto."; $("vMonto").focus(); return; }
      if (!acc(cuenta)) { $("vMsg").textContent = "Elige una cuenta."; return; }
      const op = $("vOp").value.trim().replace(/\s+/g, "");
      if (findOp(op) && !dupOk) { dupOk = true; $("vMsg").textContent = "Esta operación ya está registrada. Si de verdad es otra, toca “Registrar igual”."; upd(); $("vSave").textContent = "Sí, registrar igual"; return; }
      const ac = accCur(cuenta); let amount = monto, orig = null;
      if (cur !== ac) { const v = convert(monto, cur, ac); if (v == null) { $("vMsg").textContent = "Para convertir la moneda pon primero el tipo de cambio (escribe “tc 3.75” en el chat)."; return; } amount = Math.round(v * 100) / 100; orig = { monto, moneda: cur, tc: rate() }; }
      let ts = $("vFecha").value ? new Date($("vFecha").value).getTime() : Date.now();
      if (!(ts > 0)) ts = Date.now(); ts = Math.min(ts, Date.now());
      const t = tipo(), desc = cap($("vDesc").value.trim()) || defaultDesc(p, t);
      let cat = t === "in" ? "Ingreso" : $("vCat").value === "Ingreso" ? "Otros" : $("vCat").value;
      if ($("vWa") && $("vWa").checked) shareImg(ph.full, `voucher-${desc}`.replace(/[^\w\s.-]+/g, "").slice(0, 60));
      $("vSave").disabled = true; $("vSave").textContent = "Guardando…";
      const key = "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      try { await fotoPut(key, { blob: ph.full, thumb: ph.thumb, w: ph.w, h: ph.h, ts: Date.now(), name: String(name || "").slice(0, 80) }); }
      catch (e) { $("vSave").disabled = false; $("vSave").textContent = "Registrar"; $("vMsg").textContent = "No pude guardar la foto en este equipo (¿memoria llena?). Libera espacio e intenta de nuevo."; return; }
      const texto = `🧾 ${p.banco || "Voucher"}: ${desc} · ${fmt(monto, cur)}${op ? " · Op. " + op : ""}`;
      const mov = { ts, tipo: t, monto: amount, orig, desc, cat, texto, cuenta, op, foto: key };
      let vid = null; const bpv = budgetPct();
      try { vid = await store.add(mov); }
      catch (e) { await dropFoto(key).catch(() => {}); $("vSave").disabled = false; $("vSave").textContent = "Registrar"; $("vMsg").textContent = "No se pudo registrar. Intenta de nuevo."; return; }
      buzz(15); finish();
      if (sel !== cuenta) { filterCat = null; setSel(cuenta); }
      const after = (balances()[cuenta] || 0);
      // a voucher from an earlier day lands higher in the chat: take the person to it
      setTimeout(() => { const nm = movs.find((x) => x.foto === key); const el = nm && document.querySelector(`.rc[data-rc="${CSS.escape(nm.id)}"]`); if (el) { const row = el.closest(".row"); const me = row && row.previousElementSibling; (me || el).scrollIntoView({ block: "center", behavior: "smooth" }); el.classList.add("flash"); } }, 700);
      if (vid) toast(`${t === "in" ? "Ingreso" : "Gasto"} registrado: ${fmt(amount, ac)}` + (t === "out" ? budgetNote(bpv) : ""), async () => { await store.remove(vid); await dropFoto(key).catch(() => {}); });
      say(`${t === "in" ? "Ingreso" : "Gasto"} registrado con su voucher: <b>${esc(desc)}</b> ${esc(fmt(t === "in" ? amount : -amount, ac))}. ${esc(accName(cuenta))} queda en <b>${esc(fmt(after, ac))}</b>.`);
      suggestFijo({ ...mov, monto: amount });
    };
  }

  // the same payment as last month (same account, name and amount) → offer to keep it as a pago fijo, once per name
  function suggestFijo(mv) {
    if (!mv || mv.tipo === "tr" || !mv.desc || pendingRepeat) return;
    const k = catKey(mv.desc); if (!k || k.length < 3) return;
    if (fijos.some((f) => f.cuenta === mv.cuenta && (norm(f.nombre) === norm(mv.desc) || catKey(f.nombre) === k))) return;
    let asked = {}; try { asked = JSON.parse(localStorage.getItem("caja-fijo-asked") || "{}") || {}; } catch (e) {}
    if (asked[k]) return;
    const d = new Date(mv.ts), a = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime(), z = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    if (!movs.some((x) => x.cuenta === mv.cuenta && x.tipo === mv.tipo && x.ts >= a && x.ts < z && Math.abs(x.monto - mv.monto) < 0.005 && catKey(x.desc) === k)) return;
    asked[k] = 1; try { localStorage.setItem("caja-fijo-asked", JSON.stringify(asked)); } catch (e) {}
    const dia = d.getDate(), cur = accCur(mv.cuenta);
    pendingRepeat = { nombre: mv.desc, monto: mv.monto, cur, dia, cuenta: mv.cuenta, tipo: mv.tipo, cat: mv.cat || catOf(mv.desc, mv.tipo) };
    say(`El mes pasado también registraste <b>${esc(mv.desc)}</b> por ${esc(fmt(mv.monto, cur))}. ¿Lo guardo como <b>pago fijo</b> el día ${dia}? Te lo recuerdo cada mes y nunca se registra dos veces.<div class="opts row"><button class="opt primary" type="button" data-rep="si">Sí, guardar pago fijo</button><button class="opt" type="button" data-rep="no">No, gracias</button></div>`);
  }
  // attach a photo to a movement that already exists (same id, nothing else changes)
  async function attachVoucher(id, file) {
    const m = movs.find((x) => x.id === id); if (!m) return say("Ese movimiento ya no existe.");
    let ph; try { ph = await preparePhoto(file); } catch (e) { return say(`No pude abrir esa imagen (${esc(e.message || "error")}).`); }
    const key = "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), old = m.foto;
    try { await fotoPut(key, { blob: ph.full, thumb: ph.thumb, w: ph.w, h: ph.h, ts: Date.now(), name: String(file.name || "").slice(0, 80) }); }
    catch (e) { return say("No pude guardar la foto en este equipo (¿memoria llena?)."); }
    await store.put({ ...m, foto: key });
    if (old && old !== key) await dropFoto(old);
    expanded.add(id); keepScroll = true; buzz(12);
    if ($("sheet").dataset.kind === "mov" && $("sheet").classList.contains("open")) { movDetail(id); toast("Voucher adjunto. Ya puedes compartirlo."); }
    say(`Listo, el voucher quedó adjunto a <b>${esc(m.desc || "la transferencia")}</b>. Toca la foto para verla grande.`);
    // fill the operation number if the movement had none
    if (!m.op) readVoucher(ph.ocr, null).then(async (p) => { const cur = movs.find((x) => x.id === id); if (p.op && cur && !cur.op && cur.foto === key) { const dup = findOp(p.op, id); if (!dup) await store.put({ ...cur, op: p.op }); } }).catch(() => {});
  }

  // full-size viewer with download (like WhatsApp)
  // items: [{key} | {url}, name]; opts: {title, sub, onVoucher(i)}
  function viewGallery(items, start = 0, opts = {}) {
    const old = $("lightbox"); if (old) old.remove();
    const N = items.length; let cur = Math.max(0, Math.min(N - 1, start));
    const lb = document.createElement("div"); lb.id = "lightbox"; lb.className = "lightbox"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-label", opts.title || "Foto");
    lb.innerHTML = `<div class="lb-bar"><button type="button" class="lb-btn" data-lbclose="1" aria-label="Cerrar">${svgI("left", 2.2)}</button><span class="lb-t"><b></b><small></small></span>` +
      (opts.onVoucher ? `<button type="button" class="lb-btn" data-lbv="1" aria-label="Registrar como movimiento" title="Registrar como movimiento">${svgI("voucher", 2)}</button>` : "") +
      `<button type="button" class="lb-btn" data-lbshare="1" aria-label="Compartir" title="Compartir">${svgI("share", 2)}</button><a class="lb-btn" data-lbdl="1" aria-label="Descargar" title="Descargar">${svgI("dl", 2.2)}</a></div>` +
      `<div class="lb-track">${items.map((it, i) => `<div class="lb-slide" data-i="${i}"><img alt="Foto ${i + 1}" draggable="false"></div>`).join("")}</div>` +
      (N > 1 ? `<button type="button" class="lb-nav prev" aria-label="Anterior">${svgI("left", 2.4)}</button><button type="button" class="lb-nav next" aria-label="Siguiente">${svgI("right", 2.4)}</button><div class="lb-dots">${items.map(() => "<i></i>").join("")}</div>` : "");
    const track = lb.querySelector(".lb-track"), slides = [...lb.querySelectorAll(".lb-slide")];
    const urlOf = async (i) => { const it = items[i]; if (it.url) return it.url; return fotoUrl(it.key, "full").catch(() => null); };
    const load = async (i) => {
      if (i < 0 || i >= N) return; const img = slides[i].querySelector("img"); if (img.src) return;
      const u = await urlOf(i); if (u) img.src = u; else slides[i].innerHTML = `<span class="lb-miss">${fcOn() ? "Esta foto todavía no llega. Abre CAJA con internet en el equipo donde la tomaste para que se suba." : "Esta foto está en el otro dispositivo. Activa “Sincronizar” en los dos para verla aquí."}</span>`;
    };
    const paint = () => {
      lb.querySelector(".lb-t b").textContent = N > 1 ? `${cur + 1} de ${N}` : (opts.title || "Foto");
      lb.querySelector(".lb-t small").textContent = opts.sub || "";
      lb.querySelectorAll(".lb-dots i").forEach((d, i) => d.classList.toggle("on", i === cur));
      const p = lb.querySelector(".prev"), n = lb.querySelector(".next"); if (p) p.disabled = cur === 0; if (n) n.disabled = cur === N - 1;
      load(cur); load(cur + 1); load(cur - 1);
      urlOf(cur).then((u) => { const a = lb.querySelector("[data-lbdl]"); if (u) { a.href = u; a.download = items[cur].name || "foto.jpg"; } else a.removeAttribute("href"); });
    };
    const go = (i, smooth = true) => { cur = Math.max(0, Math.min(N - 1, i)); unzoom(); track.scrollTo({ left: cur * track.clientWidth, behavior: smooth ? "smooth" : "auto" }); paint(); };
    let st = 0; track.addEventListener("scroll", () => { clearTimeout(st); st = setTimeout(() => { const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); if (i !== cur) { cur = i; unzoom(); paint(); } }, 80); }, { passive: true });
    // zoom: double tap / double click where you want to look closer; drag to move around
    let zoomed = null;
    function unzoom() { if (!zoomed) return; zoomed.classList.remove("zoom"); zoomed.scrollTo(0, 0); zoomed = null; track.classList.remove("locked"); }
    function zoomAt(sl, x, y) {
      if (zoomed) return unzoom();
      const img = sl.querySelector("img"); if (!img || !img.src) return;
      const r = img.getBoundingClientRect(), fx = (x - r.left) / r.width, fy = (y - r.top) / r.height;
      sl.classList.add("zoom"); zoomed = sl; track.classList.add("locked");
      requestAnimationFrame(() => { sl.scrollLeft = fx * sl.scrollWidth - sl.clientWidth / 2; sl.scrollTop = fy * sl.scrollHeight - sl.clientHeight / 2; });
    }
    let lastTap = 0;
    track.addEventListener("click", (e) => {
      const sl = e.target.closest(".lb-slide"); if (!sl) return;
      const now = Date.now();
      if (now - lastTap < 320) { zoomAt(sl, e.clientX, e.clientY); lastTap = 0; } else { lastTap = now; setTimeout(() => { if (lastTap === now && e.target === sl && !zoomed) close(); }, 330); }
    });
    const close = () => { lb.classList.remove("open"); setTimeout(() => lb.remove(), 180); document.removeEventListener("keydown", key); if (opts.onClose) opts.onClose(); };
    const key = (e) => { if (e.key === "Escape") close(); else if (e.key === "ArrowRight") go(cur + 1); else if (e.key === "ArrowLeft") go(cur - 1); };
    lb.addEventListener("click", async (e) => {
      if (e.target.closest("[data-lbclose]")) return close();
      if (e.target.closest(".prev")) return go(cur - 1);
      if (e.target.closest(".next")) return go(cur + 1);
      if (e.target.closest("[data-lbv]")) { const i = cur; close(); return opts.onVoucher(i); }
      if (e.target.closest("[data-lbshare]")) {
        const it = items[cur]; let blob = null;
        try { const r = it.key ? await fotoGet(it.key) : null; blob = r && r.full; if (!blob || typeof blob === "string") blob = await (await fetch(typeof blob === "string" ? blob : await urlOf(cur))).blob(); } catch (er) {}
        if (!blob) return;
        const f = new File([blob], it.name || "foto.jpg", { type: blob.type || "image/jpeg" });
        if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (er) {} }
        else { const a = lb.querySelector("[data-lbdl]"); if (a.href) a.click(); }
      }
    });
    document.addEventListener("keydown", key);
    document.body.append(lb);
    requestAnimationFrame(() => { lb.classList.add("open"); track.scrollTo({ left: cur * track.clientWidth }); paint(); });
  }
  function viewPhoto(url, fname) { viewGallery([{ url, name: fname }], 0, { title: "Voucher" }); }
  async function openFoto(key, movId) {
    const u = await fotoUrl(key, "full").catch(() => null);
    if (!u) return say("La foto de este voucher no está en este equipo (se tomó en otro dispositivo).");
    const m = movs.find((x) => x.id === movId), d = m ? new Date(m.ts) : new Date();
    const fn = `voucher-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}${m && m.op ? "-op" + m.op : ""}.jpg`;
    viewGallery([{ key, name: fn }], 0, { title: "Voucher", sub: m ? `${m.desc || ""} · ${new Date(m.ts).toLocaleDateString("es-PE", { day: "numeric", month: "short" })}` : "" });
  }
  function fotoBubble(m) {
    const k = m.foto, u = fotoUrls.get(k + "|thumb");
    return `<button type="button" class="v-ph" data-foto="${esc(k)}" data-fotomov="${esc(m.id)}" aria-label="Ver voucher"><img data-fimg="${esc(k)}" alt="Voucher"${u ? ` src="${u}"` : ""}></button>`;
  }

  // images shared to CAJA from Yape/Plin/the gallery (Android "Compartir"), parked by the service worker
  async function takeShared() {
    let files = [];
    try { files = await fotoTx("share", "readwrite", async (s) => { const all = await idbReq(s.getAll()); s.clear(); return all; }); } catch (e) { return; }
    const all = (files || []).flat();
    const text = all.filter((x) => typeof x === "string").join("\n").trim();
    files = all.filter((f) => f instanceof Blob).map((b, i) => (b instanceof File ? b : new File([b], `compartido-${i + 1}.jpg`, { type: b.type || "image/jpeg" })));
    if (files.length && await tryBackup(files)) return;
    if (files.length) { closeSheet(); queueVouchers(files, "share"); }   // straight to reading: one tap to register
    else if (text && text.split(/\n/).filter((l) => l.trim()).length > 1) { closeSheet(); bulkSheet(text); }
    else if (text) { $("entrada").value = text.slice(0, 500); $("entrada").dispatchEvent(new Event("input")); $("entrada").focus(); }
  }

  // ---------- photos to the chat (like a WhatsApp group): album + caption, no movement ----------
  const linkify = (h) => h.replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)\]]/g, (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
  function notaHtml(n) {
    const k = n.fotos.length;
    const grid = k ? `<div class="alb n${Math.min(k, 4)}">${n.fotos.slice(0, 4).map((f, i) => { const u = fotoUrls.get(f + "|thumb");
      return `<button type="button" class="alb-i" data-album="${esc(n.id)}" data-i="${i}" aria-label="Ver foto ${i + 1} de ${k}"><img data-fimg="${esc(f)}" alt=""${u ? ` src="${u}"` : ""}>${i === 3 && k > 4 ? `<span class="alb-more">+${k - 4}</span>` : ""}</button>`; }).join("")}</div>` : "";
    return grid + (n.texto ? `<div class="n-txt">${linkify(esc(n.texto))}</div>` : "");
  }
  function pickPhotos() { const i = $("pFile"); i.value = ""; i.click(); }
  // images from paste, drag & drop or Android "Compartir": ask what to do with them
  async function inbound(fs) {
    if (await tryBackup(fs)) return;
    if (vAttach) return queueVouchers(fs, "attach");
    if (needsNorm(fs)) return normFiles([...fs]).then((n) => { if (n.length) inbound(n); });
    const imgs = [...fs].filter((f) => f && /^image\//.test(f.type || ""));
    if (!imgs.length) return say("Solo puedo recibir imágenes o PDF.");
    composeSheet(imgs);
  }
  let cmp = null;
  function composeSheet(files, text = "") {
    if (!store) return setTimeout(() => composeSheet(files, text), 300);
    if (needsNorm(files)) return normFiles([...files]).then((n) => { if (n.length) composeSheet(n, text); });
    const take = (fs) => { for (const f of [...fs].filter((x) => x && /^image\//.test(x.type || ""))) if (cmp.items.length < 10) cmp.items.push({ f, u: URL.createObjectURL(f) }); };
    const keepTxt = cmp && $("cmpTxt") ? $("cmpTxt").value : "";
    if (!cmp) cmp = { items: [] };
    take(files);
    if (!cmp.items.length) { cmp = null; return say("Esas no son imágenes. Envía fotos o capturas (JPG o PNG)."); }
    clearTimeout(sheetT);
    $("sheetTitle").textContent = "Enviar al chat"; $("sheet").dataset.kind = "compose";
    const paint = () => {
      const n = cmp.items.length;
      $("cmpGrid").innerHTML = cmp.items.map((it, i) => `<div class="cmp-i"><img src="${it.u}" alt=""><button type="button" class="cmp-x" data-cmpx="${i}" aria-label="Quitar">${svgI("x", 2.6)}</button></div>`).join("") +
        (n < 10 ? `<button type="button" class="cmp-add" id="cmpAdd" aria-label="Agregar fotos">${svgI("plus", 2)}<small>Agregar</small></button>` : "");
      $("cmpSend").disabled = !n; $("cmpVou").disabled = !n;
      $("cmpSend").innerHTML = `${svgI("send", 2.4)}<span>Enviar${n > 1 ? ` ${n} fotos` : ""}</span>`;
      $("cmpVou").textContent = n > 1 ? `Leer ${n} vouchers` : "Leer como voucher";
    };
    $("sheetBody").innerHTML = `<div class="cmp-grid" id="cmpGrid"></div>
      <textarea id="cmpTxt" rows="2" maxlength="4000" placeholder="Añade un comentario…"></textarea>
      <div class="cmp-acts"><button class="opt" type="button" id="cmpVou"></button><button class="opt primary" type="button" id="cmpSend"></button></div>
      <p class="cmp-hint" id="cmpHint" hidden>${svgI("voucher", 2)}<span>Parece un comprobante de pago. Puedes registrarlo como movimiento o solo enviarlo al chat.</span></p>
      <p class="sheet-note">“Enviar” las deja en el chat como mensaje, sin tocar tus saldos. “Leer como voucher” lee el monto y la operación para registrarlo como movimiento.</p>`;
    $("cmpTxt").value = (keepTxt || (text ? String(text) : "")).slice(0, 4000);
    paint();
    // a single photo is checked in the background: if it is a Yape/Plin/bank receipt, registering it becomes the main button
    if (cmp.items.length === 1) {
      const it = cmp.items[0];
      $("cmpVou").insertAdjacentHTML("afterbegin", `<span class="cmp-spin" aria-hidden="true"></span>`);
      peekVoucher(it.f).then((p) => {
        const v = $("cmpVou"); if (!cmp || cmp.items.length !== 1 || cmp.items[0] !== it || !v) return;
        const sp = v.querySelector(".cmp-spin"); if (sp) sp.remove();
        if (p && p.lista && p.lista.length > 1) { v.classList.add("primary"); $("cmpSend").classList.remove("primary"); v.innerHTML = `${svgI("voucher", 2.2)}<span>Registrar ${p.lista.length} movimientos</span>`; $("cmpHint").hidden = false; }
        else if (p && p.monto != null && (p.banco || p.op || p.tipo)) {
          v.classList.add("primary"); $("cmpSend").classList.remove("primary");
          v.innerHTML = `${svgI("voucher", 2.2)}<span>Registrar ${esc(p.banco || (p.clase ? "compra" : "voucher"))} · ${esc(fmt(p.monto, p.cur || "PEN"))}</span>`;
          $("cmpHint").hidden = false;
        }
      });
    }
    $("cmpGrid").onclick = (e) => {
      const x = e.target.closest("[data-cmpx]"); if (x) { const it = cmp.items.splice(+x.dataset.cmpx, 1)[0]; URL.revokeObjectURL(it.u); if (!cmp.items.length) { cmp = null; return closeSheet(); } return paint(); }
      if (e.target.closest("#cmpAdd")) { const i = $("pFile"); i.value = ""; i.click(); }
    };
    $("cmpVou").onclick = () => { const fs = cmp.items.map((it) => it.f); dropCompose(); closeSheet(); queueVouchers(fs, "compose"); };
    $("cmpSend").onclick = async () => {
      const b = $("cmpSend"); if (b.disabled) return; b.disabled = true; $("cmpVou").disabled = true; b.querySelector("span").textContent = "Enviando…";
      const keys = [], want = cmp.items.length;
      for (const it of cmp.items) {
        try {
          const ph = await preparePhoto(it.f), key = "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
          await fotoPut(key, { blob: ph.full, thumb: ph.thumb, w: ph.w, h: ph.h, ts: Date.now(), name: String(it.f.name || "").slice(0, 80) });
          keys.push(key);
        } catch (er) {}
      }
      if (!keys.length) { b.disabled = false; $("cmpVou").disabled = false; b.querySelector("span").textContent = "Enviar"; return say("No pude guardar las fotos en este equipo (¿memoria llena?)."); }
      const n = { id: "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts: Date.now(), texto: $("cmpTxt").value.trim().slice(0, 4000), fotos: keys, ...(acc(sel) ? { cuenta: sel } : {}) };
      dropCompose(); closeSheet(); buzz(12);
      try { await store.addNota(n); } catch (er) { for (const k of keys) await dropFoto(k); return say("No se pudo enviar. Intenta de nuevo."); }
      if (keys.length < want) say("Algunas fotos no se pudieron abrir.");
    };
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
    if (!text && innerWidth >= 960) setTimeout(() => $("cmpTxt") && $("cmpTxt").focus(), 250);
  }
  function dropCompose() { if (!cmp) return; for (const it of cmp.items) URL.revokeObjectURL(it.u); cmp = null; }
  function openAlbum(id, i) {
    const n = notas.find((x) => x.id === id); if (!n) return;
    const d = new Date(n.ts), stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    viewGallery(n.fotos.map((key, k) => ({ key, name: `caja-${stamp}-${k + 1}.jpg` })), i, {
      title: "Foto", sub: d.toLocaleString("es-PE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + (n.texto ? " · " + n.texto.slice(0, 60) : ""),
      onVoucher: (k) => fotoAsVoucher(n.fotos[k]),
    });
  }
  async function fotoAsVoucher(key) {
    const r = await fotoGet(key).catch(() => null);
    if (!r || !r.full) return say("Esa foto no está en este equipo.");
    let blob = r.full; if (typeof blob === "string") blob = await (await fetch(blob)).blob();
    queueVouchers([new File([blob], "voucher.jpg", { type: blob.type || "image/jpeg" })], "nota");
  }
  function notaSheet(id) {
    const n = notas.find((x) => x.id === id); if (!n) return;
    clearTimeout(sheetT);
    $("sheetTitle").textContent = n.fotos.length ? (n.fotos.length > 1 ? `Álbum · ${n.fotos.length} fotos` : "Foto") : "Mensaje"; $("sheet").dataset.kind = "nota";
    const when = new Date(n.ts).toLocaleString("es-PE", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    $("sheetBody").innerHTML = `<p class="sheet-note">Enviado el ${esc(when)}.</p><div class="m-group">` +
      (n.fotos.length ? `<button class="m-row" type="button" data-nalb="${esc(id)}"><span class="ic">${svgI("fotos")}</span><span class="m-t"><b>Ver ${n.fotos.length > 1 ? "fotos" : "foto"}</b><small>Deslizar, acercar, compartir o descargar</small></span></button>
        <button class="m-row" type="button" data-nvou="${esc(id)}"><span class="ic">${svgI("voucher")}</span><span class="m-t"><b>Registrar como movimiento</b><small>Leer ${n.fotos.length > 1 ? "estas fotos" : "esta foto"} como voucher</small></span></button>` : "") +
      (n.texto ? `<button class="m-row" type="button" data-ncopy="${esc(id)}"><span class="ic">${svgI("copy")}</span><span class="m-t"><b>Copiar texto</b><small>${esc(n.texto.slice(0, 60))}</small></span></button>` : "") +
      `<button class="m-row danger" type="button" data-ndel="${esc(id)}"><span class="ic">${svgI("trash")}</span><span class="m-t"><b>Eliminar mensaje</b><small>${n.fotos.length ? "También se borran sus fotos de este equipo" : "No afecta tus saldos"}</small></span></button></div>`;
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
  }
  async function notaAction(t) {
    if (t.dataset.nalb) { closeSheet(); return openAlbum(t.dataset.nalb, 0); }
    if (t.dataset.nvou) { const n = notas.find((x) => x.id === t.dataset.nvou); closeSheet(); if (!n) return; const fs = []; for (const k of n.fotos) { const r = await fotoGet(k).catch(() => null); if (r && r.full) { let b = r.full; if (typeof b === "string") b = await (await fetch(b)).blob(); fs.push(new File([b], "voucher.jpg", { type: b.type || "image/jpeg" })); } } if (!fs.length) return say("Las fotos de ese mensaje no están en este equipo."); return queueVouchers(fs, "nota"); }
    if (t.dataset.ncopy) { const n = notas.find((x) => x.id === t.dataset.ncopy); try { await navigator.clipboard.writeText(n ? n.texto : ""); t.querySelector("b").textContent = "Copiado ✓"; } catch (e) {} return; }
    if (t.dataset.ndel) {
      if (t.dataset.armed !== "1") { t.dataset.armed = "1"; t.querySelector("b").textContent = "¿Seguro? Toca otra vez para eliminar"; buzz(10); return; }
      const n = notas.find((x) => x.id === t.dataset.ndel); closeSheet(); if (!n) return;
      keepScroll = true; await store.removeNota(n.id); for (const k of n.fotos) await dropFoto(k); buzz(20);
    }
  }

  // ---------- receipts ----------
  const opCode = (ts) => String((Math.imul(Math.floor(ts / 7) ^ 0x5bd1e995, 2654435761) >>> 0) % 1000000).padStart(6, "0");
  function movReply(m) {
    const b = balances(m.ts);
    const fresh = Date.now() - m.ts < 4000;
    const word = m.tipo === "out" ? "Pagado" : m.tipo === "in" ? "Recibido" : "Transferido";
    const ok = `<span class="stamp${fresh ? " fresh" : ""}" style="--cc:${m.tipo === "out" ? "var(--red)" : m.tipo === "in" ? "var(--green)" : "var(--c2)"}">${word}</span>`;
    const more = `<button class="rc-more" type="button" data-mov="${esc(m.id)}" aria-label="Opciones del movimiento">${svgI("more", 2.4)}</button>`;
    const open = expanded.has(m.id);
    const when = new Date(m.ts).toLocaleString("es-PE", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    const details = open ? `<div class="rc-more-info"><div class="tk-foot"><span>Fecha</span><b>${esc(when)}</b></div>` + (m.texto ? `<div class="tk-foot"><span>Escribiste</span><b>${esc(m.texto)}</b></div>` : "") +
      (m.orig ? `<div class="tk-foot"><span>Monto original</span><b>${esc(fmt(m.orig.monto, m.orig.moneda))} · TC ${esc(m.orig.tc.toFixed(3))}</b></div>` : "") +
      (m.op ? `<div class="tk-foot"><span>N° de operación</span><b>${esc(m.op)}</b></div>` : `<div class="tk-foot"><span>Código CAJA</span><b>${opCode(m.ts)}</b></div>`) +
      `<div class="rc-actions v-acts">${m.foto ? `<button class="opt" type="button" data-foto="${esc(m.foto)}" data-fotomov="${esc(m.id)}">🧾 Ver voucher</button><button class="opt" type="button" data-attach="${esc(m.id)}">📎 Cambiar foto</button>` : `<button class="opt" type="button" data-attach="${esc(m.id)}">📎 Adjuntar voucher</button>`}</div>` +
      `<div class="rc-actions three"><button class="opt" type="button" data-editmov="${esc(m.id)}">✎ Editar</button><button class="opt" type="button" data-dup="${esc(m.id)}">↻ Repetir hoy</button><button class="opt danger" type="button" data-mov="${esc(m.id)}">Eliminar</button></div></div>` : "";
    if (m.tipo === "tr") {
      const cd = accCur(m.desde), ch = accCur(m.hacia);
      return `<div class="rc${open ? " open" : ""}" data-rc="${esc(m.id)}" style="--k:var(--blue)"><div class="rc-head"><span class="rc-ic" style="--cat:#8ccfff">${catIco("Transferencia")}</span><span class="rc-t"><b>Transferencia</b><small>${m.desde === sel ? "A " + esc(accName(m.hacia)) : "De " + esc(accName(m.desde))}, ${esc(hhmm(m.ts))}</small></span><span class="rc-amt ${m.desde === sel ? "out" : "in"}">${m.desde === sel ? "−" : "+"}${esc(m.hacia === sel && m.montoDest != null ? sinSol(m.montoDest, ch) : sinSol(m.monto, cd))}</span></div>` +
        (cd !== ch && m.montoDest != null ? `<div class="tk-sub">Llegan ${esc(fmt(m.montoDest, ch))} · TC ${esc(m.orig && m.orig.tc ? m.orig.tc.toFixed(3) : "")}</div>` : "") +
        `<div class="rc-foot">${ok}${m.foto ? `<span class="v-clip" title="Con voucher">${svgI("voucher", 2)}</span>` : ""}<span class="sal">${esc(accName(m.hacia))} <b>${esc(fmt(b[m.hacia] || 0, ch))}</b></span>${more}</div>${details}</div>`;
    }
    const cur = accCur(m.cuenta);
    const label = m.desc || (m.tipo === "in" ? "Ingreso" : "Gasto");
    const conv = m.orig ? `<div class="tk-sub">${esc(fmt(m.orig.monto, m.orig.moneda))} × TC ${esc(m.orig.tc.toFixed(3))}</div>` : "";
    return `<div class="rc${open ? " open" : ""}" data-rc="${esc(m.id)}" style="--k:${m.tipo === "in" ? "var(--green)" : accColor(m.cuenta)}"><div class="rc-head"><span class="rc-ic" style="--cat:${m.tipo === "in" ? "#4fd68c" : CAT_COL[m.cat] || "#e2c480"}">${catIco(m.cat)}</span><span class="rc-t"><b>${esc(label)}</b><small>${esc(m.cat)}${m.foto ? ", con voucher" : ""}, ${esc(hhmm(m.ts))}</small></span>` +
      `<span class="rc-amt ${m.tipo}">${m.tipo === "out" ? "−" : "+"}${esc(sinSol(m.monto, cur))}</span></div>${conv}` +
      (m.tipo === "out" ? limitLine(m.cat, m.ts, m.cuenta).replace('<div class="tk-hr"></div>', "") : "") +
      `<div class="rc-foot">${ok}${m.foto ? `<span class="v-clip" title="Con voucher">${svgI("voucher", 2)}</span>` : ""}<span class="sal">Saldo <b>${esc(fmt(b[m.cuenta] || 0, cur))}</b></span>${more}</div>${details}</div>`;
  }

  // ---------- guided flows (bank-style) ----------
  let flow = null, stepSeq = 0, settleT = null, collapsed = false;
  const collapsedPref = () => collapsed;
  function settle() { if (Date.now() > moodUntil) setMood("o", 420); clearTimeout(settleT); settleT = setTimeout(() => { for (const e of ephemeral) e.pending = false; render(); }, 420); }
  function ask(html, opts = [], layout = "chips", input = null) {
    flow.step = ++stepSeq; flow.opts = opts; flow.input = input;
    ephemeral.push({ ts: Date.now() + 0.5, who: "bot", html, opts, layout, step: flow.step, pending: true });
    $("entrada").placeholder = input === "amount" ? "Escribe el monto, ej. 25.50" : input === "text" ? "Escribe aquí…" : "Elige una opción o escribe";
    render(); settle();
  }
  function endFlow() { flow = null; $("entrada").placeholder = "Ej: pagué 18 de menú"; render(); }
  function cancelFlow() { if (!flow) return; endFlow(); say("Operación cancelada."); }
  const amountOpts = (list) => list.map((n) => ({ label: fmt(n).replace(".00", ""), val: n }));
  const accountOpts = (except) => cuentas.filter((c) => c.id !== except).map((c) => ({ label: c.nombre, sub: fmt(balances()[c.id], c.moneda), val: c.id }));
  const row = (k, v, cls = "") => `<div class="tk-foot"><span>${esc(k)}</span><b class="${cls}">${esc(v)}</b></div>`;
  const ymdOf = (ts) => { const d = new Date(ts); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const fechaTxt = (ts) => { if (!ts) return "Hoy"; const t0 = new Date(); t0.setHours(0, 0, 0, 0); const d = new Date(ts); d.setHours(0, 0, 0, 0); const k = Math.round((t0 - d) / 864e5); return k <= 0 ? "Hoy" : k === 1 ? "Ayer" : new Date(ts).toLocaleDateString("es-PE", { weekday: "short", day: "numeric", month: "short", year: d.getFullYear() !== t0.getFullYear() ? "numeric" : undefined }); };
  // a chosen day keeps the current time of day, so the order inside that day stays natural; never in the future
  const dayTs = (y, mo, dd) => { const n = new Date(), x = new Date(y, mo, dd, n.getHours(), n.getMinutes(), n.getSeconds()); return Math.min(x.getTime(), Date.now()); };
  const amtTxt = (d, acCur) => (d.cur && d.cur !== acCur ? fmt(d.monto, d.cur) : fmt(d.monto, acCur || "PEN"));

  const FLOWS = {
    mov: {
      next(f) {
        const d = f.d, gasto = f.tipo === "out";
        if (d.monto == null) return ask(`¿Cuánto ${gasto ? "gastaste" : "recibiste"}?<div class="tk-sub">Elige o escribe el monto. Para dólares escribe, por ejemplo, “20 dólares”.</div>`, amountOpts(gasto ? [10, 20, 50, 100, 200, 500] : [100, 500, 1000, 1500, 2000, 3000]), "amounts", "amount");
        if (!d.cuenta) return ask(gasto ? "¿De qué cuenta sale?" : "¿A qué cuenta entra?", accountOpts(), "cards");
        if (gasto && !d.cat) return ask("¿En qué categoría?", [...CATS.map((c) => ({ label: `${c.e} ${c.n}`, val: c.n })), { label: "🧾 Otros", val: "Otros" }], "grid");
        if (!gasto && d.desc == null) return ask("¿De dónde vino?", ["Sueldo", "Yape / Plin", "Cachuelo", "Venta", "Devolución", "Otro"].map((x) => ({ label: x, val: x === "Otro" ? "" : x })), "chips", "text");
        if (gasto && d.desc == null) {
          const c = CATS.find((x) => x.n === d.cat);
          const sug = c ? c.w.slice(0, 4).map((w) => cap(w)) : [];
          return ask("¿Quieres agregar una nota?", [...sug.map((s) => ({ label: s, val: s })), { label: "Omitir", val: "" }], "chips", "text");
        }
        if (d.pickDate) return ask(`¿Qué fecha le pongo?<div class="tk-sub">Elige o escoge en el calendario. También puedes escribir “15/12” o “el lunes”.</div><input class="ed-in fl-date" type="date" max="${today()}" value="${esc(ymdOf(d.when || Date.now()))}" data-flstep="${stepSeq + 1}" aria-label="Fecha">`,
          [{ label: "Hoy", val: "D:0" }, { label: "Ayer", val: "D:1" }, { label: "Anteayer", val: "D:2" }], "chips", "fecha");
        const cur = accCur(d.cuenta);
        return ask(`<div class="tk"><span class="tk-title">Confirma tu ${gasto ? "gasto" : "ingreso"}</span><div class="cf-amt ${gasto ? "out" : "in"}">${gasto ? "−" : "+"}${esc(amtTxt(d, cur))}</div>` +
          `<div class="tk-foot"><span>Cuenta</span>${accTag(d.cuenta)}</div>` + (gasto ? row("Categoría", d.cat) : "") + row(gasto ? "Nota" : "Origen", d.desc || "—") + row("Fecha", fechaTxt(d.when)) +
          (d.cur && d.cur !== cur && rate() ? row("Se registra como", fmt(convert(d.monto, d.cur, cur), cur)) : "") + `</div>`,
          [{ label: "Confirmar", val: "ok", primary: true }, { label: "Cancelar", val: "no" }, { label: "📅 Cambiar fecha", val: "fecha" }, ...(cuentas.length > 1 ? [{ label: "Cambiar cuenta", val: "acct" }] : [])], "row");
      },
      async commit(f) {
        const d = f.d, gasto = f.tipo === "out";
        const text = `${gasto ? "Gasto" : "Ingreso"} de ${amtTxt(d, accCur(d.cuenta))}${d.desc ? " · " + d.desc : ""}`;
        endFlow();
        await handle(text, null, { cmd: "mov", tipo: f.tipo, monto: d.monto, cur: d.cur, desc: d.desc ? cap(d.desc) : "", cat: gasto ? d.cat : "Ingreso", ids: [d.cuenta], ...(d.when ? { when: d.when } : {}) });
      },
    },
    transferir: {
      next(f) {
        const d = f.d;
        if (d.monto == null) return ask("¿Cuánto quieres transferir?", amountOpts([50, 100, 200, 500, 1000]), "amounts", "amount");
        if (!d.desde) return ask("¿Desde qué cuenta?", accountOpts(d.hacia), "cards");
        if (!d.hacia) return ask("¿A qué cuenta?", accountOpts(d.desde), "cards");
        const cd = accCur(d.desde), ch = accCur(d.hacia);
        const src = d.cur && d.cur !== cd ? convert(d.monto, d.cur, cd) : d.monto;
        return ask(`<div class="tk"><span class="tk-title">Confirma la transferencia</span><div class="cf-amt">${esc(amtTxt(d, cd))}</div>` + row("Desde", accName(d.desde)) + row("Hacia", accName(d.hacia)) +
          (cd !== ch && rate() && src != null ? row("Llegan", fmt(convert(src, cd, ch), ch)) : "") + `</div>`,
          [{ label: "Confirmar", val: "ok", primary: true }, { label: "Cancelar", val: "no" }], "row");
      },
      async commit(f) {
        const d = f.d; endFlow();
        await handle(`Transferencia de ${amtTxt(d, accCur(d.desde))}: ${accName(d.desde)} → ${accName(d.hacia)}`, null, { cmd: "tr", monto: d.monto, cur: d.cur, desde: d.desde, hacia: d.hacia });
      },
    },
    reporte: {
      next(f) {
        const d = f.d;
        if (!d.kind) return ask("¿En qué formato lo quieres?", [{ label: "📄 PDF", val: "pdf" }, { label: "📊 Excel", val: "xlsx" }, { label: "🖼️ Imagen", val: "img" }], "row");
        if (!d.per) return ask("¿De qué periodo?", [{ label: "Este mes", val: "este mes" }, { label: "Mes pasado", val: "mes pasado" }, { label: "Todo el historial", val: "todo" }], "chips");
        if (!d.scope) { if (cuentas.length <= 1) d.scope = "one"; else return ask("¿De qué cuenta?", [...cuentas.map((c) => ({ label: c.nombre, sub: c.moneda === "USD" ? "Dólares" : "Soles", val: c.id })), { label: "Cada cuenta por separado", sub: `${cuentas.length} archivos`, val: "each" }], "cards"); }
        f.done = true; return FLOWS.reporte.commit(f);
      },
      async commit(f) {
        const d = f.d; endFlow();
        try { await exportar(d.kind, d.per, d.scope === "each" ? cuentas.map((c) => c.id) : d.scope && d.scope !== "one" ? [d.scope] : null); }
        catch (e) { ephemeral = ephemeral.filter((x) => !/Preparando/.test(x.html)); say(`No pude generar el archivo (${esc((e && e.message) || "error")}). Revisa tu conexión e inténtalo otra vez.`); }
      },
    },
    cuenta: {
      next(f) {
        const d = f.d;
        if (!d.nombre) return ask("¿Cómo se llama la cuenta?", ["Efectivo", "BCP", "Interbank", "BBVA", "Ahorros", "Tarjeta"].filter((n) => !cuentas.some((c) => norm(c.nombre) === norm(n))).map((x) => ({ label: x, val: x })), "chips", "text");
        if (!d.moneda) return ask(`¿En qué moneda está <b>${esc(d.nombre)}</b>?`, [{ label: "Soles (S/)", val: "PEN" }, { label: "Dólares (US$)", val: "USD" }], "row");
        if (d.monto == null) return ask("¿Con cuánto empieza?", [{ label: "Empieza en 0", val: 0 }, ...amountOpts([100, 500, 1000])], "amounts", "amount");
        f.done = true; return FLOWS.cuenta.commit(f);
      },
      async commit(f) { const d = f.d; endFlow(); await handle("", null, { cmd: "nueva", nombre: cap(d.nombre), moneda: d.moneda, monto: d.monto, silent: true }); },
    },
    recuento: {
      next(f) { if (!f.d.nombre) return ask("¿Cómo se llama el nuevo recuento?<div class=\"tk-sub\">Tendrá sus propias cuentas, movimientos y topes.</div>", ["Viaje", "Negocio", "Casa", "Universidad"].map((x) => ({ label: x, val: x })), "chips", "text"); f.done = true; return FLOWS.recuento.commit(f); },
      async commit(f) { const n = f.d.nombre; endFlow(); await handle("", null, { cmd: "lib-new", nombre: cap(n), silent: true }); },
    },
    tc: {
      next(f) { if (f.d.monto == null) return ask(`¿A cuánto está el dólar hoy?${rate() ? `<div class="tk-sub">Ahora uso S/ ${esc(rate().toFixed(3))}${tc && tc.fecha ? " del " + esc(shortDate(tc.fecha)) : ""}.</div>` : ""}`, [], "chips", "amount"); f.done = true; return FLOWS.tc.commit(f); },
      async commit(f) { const v = f.d.monto; endFlow(); await handle("", null, { cmd: "tc", valor: v, silent: true }); },
    },
    fijo: {
      next(f) {
        const d = f.d;
        if (!d.nombre) return ask("¿Qué pago se repite cada mes?<div class=\"tk-sub\">CAJA te avisará el día que toque para registrarlo con un toque.</div>", ["Alquiler", "Luz", "Agua", "Internet", "Celular", "Netflix", "Spotify", "Gimnasio", "Sueldo"].map((x) => ({ label: x, val: x })), "chips", "text");
        if (!d.tipo) return ask(`¿<b>${esc(d.nombre)}</b> es un gasto o un ingreso?`, [{ label: "Gasto", val: "out" }, { label: "Ingreso", val: "in" }], "row");
        if (d.monto == null) return ask(`¿De cuánto es ${esc(d.nombre)}?<div class="tk-sub">Si es en dólares, escribe por ejemplo “9.99 dólares”.</div>`, amountOpts([30, 50, 100, 500, 1000]), "amounts", "amount");
        if (d.dia == null) return ask("¿Qué día del mes toca?", [1, 5, 10, 15, 20, 25, 28, 30].map((n) => ({ label: "Día " + n, val: n })), "amounts", "amount");
        if (!d.cuenta) { if (cuentas.length === 1) d.cuenta = cuentas[0].id; else return ask(d.tipo === "out" ? "¿De qué cuenta sale?" : "¿A qué cuenta entra?", accountOpts(), "cards"); }
        return ask(`<div class="tk"><span class="tk-title">Nuevo pago fijo</span><div class="cf-amt ${d.tipo}">${d.tipo === "out" ? "−" : "+"}${esc(fmt(d.monto, d.cur || accCur(d.cuenta)))}</div>` +
          row("Qué", d.nombre) + row("Cada mes, el día", String(d.dia)) + `<div class="tk-foot"><span>Cuenta</span>${accTag(d.cuenta)}</div></div>`,
          [{ label: "Guardar", val: "ok", primary: true }, { label: "Cancelar", val: "no" }], "row");
      },
      async commit(f) {
        const d = f.d; endFlow();
        const cat = d.tipo === "in" ? "Ingreso" : catOf(d.nombre, "out");
        const now = new Date(), ym = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
        const item = { id: newId("f"), nombre: cap(d.nombre), monto: d.monto, cur: d.cur || null, dia: d.dia, cuenta: d.cuenta, tipo: d.tipo, cat, last: "" };
        await store.save({ fijos: [...fijos, item] });
        say(`Listo, <b>${esc(item.nombre)}</b> quedó como pago fijo el día ${item.dia} de cada mes.` + (new Date().getDate() >= item.dia ? ` Como el día ${item.dia} ya pasó este mes, te pregunto ahora si lo registro.` : ` Te avisaré ese día.`));
        void ym;
      },
    },
    delmov: {
      next(f) {
        const m = movs.find((x) => x.id === f.d.id);
        if (!m) { endFlow(); return say("Ese movimiento ya no existe."); }
        return ask(`¿Eliminar este movimiento?<div class="tk-sub">${esc(m.texto)} · Op. ${esc(m.op || opCode(m.ts))}</div>${m.foto ? `<div class="v-warn">🧾 También se borrará la foto de su voucher de este equipo.</div>` : ""}`, [{ label: "Eliminar", val: "ok", primary: true }, { label: "Cancelar", val: "no" }], "row");
      },
      async commit(f) { const id = f.d.id; const m = movs.find((x) => x.id === id); endFlow(); if (!m) return say("Ese movimiento ya no existe."); await borrarMov(id); say(`Movimiento eliminado${m.foto ? " junto con la foto de su voucher" : ""}. El saldo ya se recalculó.`); },
    },
  };
  function startFlow(kind, extra = {}) { window.parent.NIDO.enVista("caja", "chat");
    if (vista !== "chat") setVista("chat", true);
    if (!store) return;
    closeSheet();
    ephemeral = ephemeral.filter((e) => !e.tmp);
    const fromList = cuentas.length >= 2 && Date.now() - chatDesde < 1200;
    flow = { kind, d: {}, fromList, t0: Date.now() - 1, ...extra };
    FLOWS[kind].next(flow);
  }
  // the question started in one chat but the money is in another account: the conversation follows it
  function moveFlowTo(f, id) {
    if (!id || !acc(id) || id === sel || cuentas.length < 2) return;
    for (const e of ephemeral) if (e.ts >= f.t0 && (e.acc === sel || e.acc === undefined)) e.acc = id;
    chatLimit = 50; sel = id; try { localStorage.setItem("caja-sel", id); } catch (e) {}
  }
  async function answer(v) {
    const f = flow;
    if (!f) return;
    const def = FLOWS[f.kind];
    if (f.kind === "fijo" && f.d.monto != null && f.d.dia == null && f.input === "amount") {
      const dia = Math.round(typeof v === "number" ? v : v.monto);
      if (!(dia >= 1 && dia <= 31)) { say("Elige un día entre 1 y 31."); return def.next(f); }
      f.d.dia = dia; return def.next(f);
    }
    if (f.d.monto == null && f.input === "amount") {
      if (typeof v === "number") { f.d.monto = v; f.d.cur = null; } else { f.d.monto = v.monto; f.d.cur = v.cur; }
      if (f.kind === "mov" || f.kind === "transferir") await ensureDefault();
      if (f.kind === "mov" && cuentas.length === 1) f.d.cuenta = cuentas[0].id;
      if (f.kind === "mov" && sel !== "all" && acc(sel) && !f.fromList) f.d.cuenta = sel;
      return def.next(f);
    }
    const last = ephemeral.filter((e) => e.step === f.step)[0];
    const q = last ? last.html : "";
    if (v === "acct") { f.d.cuenta = null; f.fromList = true; return def.next(f); }
    if (v === "fecha") { f.d.pickDate = true; return def.next(f); }
    if (f.d.pickDate) {
      let ts = null;
      if (typeof v === "string" && /^D:\d$/.test(v)) { const n = new Date(); ts = +v.slice(2) ? dayTs(n.getFullYear(), n.getMonth(), n.getDate() - +v.slice(2)) : null; }
      else if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) { const [y, mo, dd] = v.split("-").map(Number); ts = dayTs(y, mo - 1, dd); if (ymdOf(ts) === today()) ts = null; }
      else if (v && typeof v === "object" && "fecha" in v) {
        const tx = String(v.fecha).trim(), low = norm(tx);
        if (/^hoy$/.test(low)) ts = null;
        else if (/^ayer$/.test(low)) { const n = new Date(); ts = dayTs(n.getFullYear(), n.getMonth(), n.getDate() - 1); }
        else if (/^anteayer|antes de ayer$/.test(low)) { const n = new Date(); ts = dayTs(n.getFullYear(), n.getMonth(), n.getDate() - 2); }
        else { const dt = takeDate("x " + tx + " x"); if (!dt || dt.invalid || dt.future) { say(dt && dt.future ? "Esa fecha todavía no llega. Elige un día de hoy hacia atrás." : "No entendí esa fecha. Prueba con “15/12”, “ayer” o elígela en el calendario."); return def.next(f); } ts = Math.min(dt.ts, Date.now()); }
      } else return def.next(f);
      f.d.when = ts; f.d.pickDate = false; return def.next(f);
    }
    if (v === "ok" || v === "no") { if (v === "no") return cancelFlow(); return def.commit(f); }
    if (f.kind === "mov") {
      if (!f.d.cuenta) { f.d.cuenta = v; moveFlowTo(f, v); }
      else if (f.tipo === "out" && !f.d.cat) f.d.cat = v;
      else f.d.desc = v;
    } else if (f.kind === "transferir") { if (!f.d.desde) f.d.desde = v; else f.d.hacia = v; }
    else if (f.kind === "reporte") { if (!f.d.kind) f.d.kind = v; else if (!f.d.per) f.d.per = v; else f.d.scope = v; }
    else if (f.kind === "cuenta") { if (!f.d.nombre) f.d.nombre = v; else f.d.moneda = v; }
    else if (f.kind === "recuento") { if (!f.d.nombre) f.d.nombre = v; }
    else if (f.kind === "fijo") {
      if (!f.d.nombre) f.d.nombre = v;
      else if (!f.d.tipo) f.d.tipo = v;
      else if (!f.d.cuenta && f.d.dia != null) f.d.cuenta = v;
    }
    void q;
    return def.next(f);
  }
  function chooseOpt(i, step) {
    if (!flow || flow.step !== step) return;
    const o = flow.opts[i];
    if (!o) return;
    const it = ephemeral.find((e) => e.step === step); if (it) it.chosen = i;
    echo(o.label); buzz(o.val === "ok" ? 20 : 8);
    answer(o.val);
  }
  async function deleteAccount(id) {
    const name = accName(id);
    // transfers with another account stay, so that account's balance does not change
    const other = (m) => (m.desde === id ? m.hacia : m.desde);
    for (const m of movs.filter((m) => touches(m, id))) { if (m.tipo === "tr" && other(m) !== id && acc(other(m))) continue; await store.remove(m.id); }
    await store.save({ cuentas: cuentas.filter((c) => c.id !== id), fijos: fijos.filter((f) => f.cuenta !== id) });
    if (sel === id) setSel("all");
    return name;
  }
  function accountsSheet() {
    clearTimeout(sheetT); $("plus").classList.remove("on");
    $("sheetTitle").textContent = "Tus cuentas";
    const bal = balances(); $("sheet").dataset.kind = "cuentas";
    $("sheetBody").innerHTML = `<button class="opt primary block" type="button" data-action="nuevacuenta">+ Nueva cuenta</button>` + (cuentas.length ? cuentas.map((c, i) => {
      const n = movs.filter((m) => touches(m, c.id)).length;
      return `<div class="acc-row" style="--cc:${acctColor(c, i)}" data-accrow="${esc(c.id)}"><div><b>${esc(c.nombre)}</b><small>${esc(fmt(bal[c.id] || 0, c.moneda))} </small><small>${n} movimiento${n === 1 ? "" : "s"}</small></div>
        <div class="acc-btns"><button type="button" data-accren="${esc(c.id)}">Renombrar</button><button type="button" class="del" data-accdel="${esc(c.id)}">Eliminar</button></div></div>`;
    }).join("") : `<p class="sheet-note">Aún no tienes cuentas.</p>`) +
      `<div class="sheet-note">Al eliminar una cuenta se borran sus gastos, ingresos y pagos fijos. Las transferencias con tus otras cuentas se conservan para que sus saldos no cambien. Toca <b>Eliminar</b> dos veces para confirmar.</div>`;
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
  }
  const CHAT_ACTS = new Set(["resumen", "topes", "deshacer", "ayuda"]);
  function runAction(a) { if (window.parent.NIDO.accion(a)) { closeSheet(); return; }
    closeSheet();
    if (!store) return;
    if (CHAT_ACTS.has(a) && vista !== "chat") setVista("chat", true);
    const say2 = (label, pre) => { flow = null; handle(label, null, pre); };
    switch (a) {
      case "voucher": return pickVouchers();
      case "fotos": return pickPhotos();
      case "instalar": return installSheet();
      case "sincronizar": return window.parent.NIDO.cuenta();
      case "gasto": return cuentas.length || true ? startFlow("mov", { tipo: "out" }) : null;
      case "ingreso": return startFlow("mov", { tipo: "in" });
      case "transferir":
        if (cuentas.length < 2) { echo(ACTIONS[a]); return say(`Para transferir necesitas al menos dos cuentas.<div class="opts row"><button class="opt primary" type="button" data-action="nuevacuenta">Crear cuenta</button></div>`); }
        return startFlow("transferir");
      case "reportes": return startFlow("reporte");
      case "nuevacuenta": return startFlow("cuenta");
      case "nuevorecuento": return startFlow("recuento");
      case "tc": return startFlow("tc");
      case "recuentos": return openSheet("libros");
      case "gcuentas": return accountsSheet();
      case "sincronizar": return syncSheet();
      case "cuentas": return accountsSheet();
      case "resumen": return say2("Resumen", { cmd: "resumen" });
      case "estadisticas": { explorarSheet(); if (vista === "chat" && acc(sel) && cuentas.length > 1) { ex.cta = sel; exPinta(); } return; }
      case "avisos": return window.parent.NIDO.avisos();
      case "fijos": return fijosSheet();
      case "presupuesto": return budgetSheet();
      case "buscar": return searchSheet();
      case "respaldo": return backupSheet();
      case "mas": return openSheet("acciones");
      case "varias": return bulkSheet("");
      case "minimo": return minSheet();
      case "resumenwa": return shareResumen();
      case "nuevofijo": return startFlow("fijo");
      case "topes": return say2("Topes", { cmd: "limites" });
      case "deshacer": return say2("Deshacer", { cmd: "undo" });
      case "ayuda": return say2("Ayuda", { cmd: "ayuda" });
    }
  }

  function temaSheet() {
    clearTimeout(sheetT);
    $("sheetTitle").textContent = "Apariencia"; $("sheet").dataset.kind = "tema";
    const opt = (k, lab, cls) => `<button class="theme-opt" type="button" data-tema="${k}" aria-pressed="${tema === k}"><i class="${cls}"></i>${lab}</button>`;
    $("sheetBody").innerHTML = `<div class="theme-opts">${opt("auto", "Automático", "t-auto")}${opt("claro", "Claro", "t-light")}${opt("oscuro", "Oscuro", "t-dark")}</div><p class="sheet-note">Automático sigue el modo de tu celular o computadora (claro de día, oscuro si lo tienes activado).</p>`;
    $("sheetBody").insertAdjacentHTML("afterbegin", `<p class="sheet-h4">Color</p><div class="theme-opts tono-opts">${[["verde", "Verde", "linear-gradient(135deg,#0f4a34 50%,#d5b06a 50%)"], ["azul", "Azul", "linear-gradient(135deg,#1c3f8f 50%,#d5b06a 50%)"]].map(([k, l, c]) => `<button class="theme-opt" type="button" data-tono="${k}" aria-pressed="${tono === k}"><i style="background:${c};width:34px;height:34px;border-radius:50%;display:block"></i>${l}</button>`).join("")}</div><p class="sheet-h4">Modo</p>`);
    $("sheetBody").querySelector(".tono-opts").onclick = (e) => {
      const b = e.target.closest("[data-tono]"); if (!b) return;
      tono = b.dataset.tono; try { localStorage.setItem("caja-tono", tono); } catch (er) {} applyTema(); buzz(8);
      $("sheetBody").querySelectorAll("[data-tono]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    };
    $("sheetBody").querySelector(".theme-opts:not(.tono-opts)").onclick = (e) => {
      const b = e.target.closest("[data-tema]"); if (!b) return;
      tema = b.dataset.tema; try { localStorage.setItem("caja-tema", tema); } catch (er) {} applyTema(); buzz(8);
      $("sheetBody").querySelectorAll("[data-tema]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    };
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
  }

  // ---------- bottom sheet ----------
  let sheetT = null;
  function openSheet(kind) {
    clearTimeout(sheetT);
    const body = $("sheetBody");
    if (kind === "acciones") {
      $("sheetTitle").textContent = "Menú";
      const DESC = { avisos: "En tu celular, aunque la app esté cerrada", minimo: "Te aviso si una cuenta baja de un monto", varias: "Pega una lista o mensajes de WhatsApp", resumenwa: "El mes y lo de hoy, listo para mandar", gasto: "Lo que pagaste", ingreso: "Lo que te entró", transferir: "Entre tus cuentas", voucher: "Foto de Yape, Plin o banco → movimiento", fotos: "Fotos o álbum al chat, con comentario", fijos: "Alquiler, servicios, sueldo…", deshacer: "Quita el último registro",
        estadisticas: "Mes, categorías y tendencia", buscar: "Por texto, monto u operación", reportes: "Estado de cuenta para descargar o mandar", cuentas: "Crear, renombrar o eliminar", topes: "Límite mensual por categoría", presupuesto: "Cuánto gastar como máximo al mes", recuentos: "Libros separados (viaje, negocio…)",
        tc: "Dólar a soles", sincronizar: "Celular y laptop con los mismos datos", respaldo: "Copia de seguridad en archivo", instalar: "Tenerla como app", apariencia: "Claro, oscuro o automático", ayuda: "Qué puedo escribir" };
      // only what's useful: extras appear when they're in use (a 2nd account, dollars, goals, caps, more recuentos)
      const usd = cuentas.some((c) => c.moneda === "USD") || movs.some((m) => m.orig && m.orig.moneda === "USD");
      const G = [["Registrar", ["gasto", "ingreso", cuentas.length > 1 && "transferir", "voucher", "varias", "fijos"]], ["Consultar", ["estadisticas", "resumenwa", "reportes"]],
        ["Organizar", ["cuentas", "presupuesto", "minimo", Object.keys(limites || {}).length && "topes", libros.length > 1 && "recuentos"]], ["Ajustes", ["avisos", usd && "tc", "sincronizar", "respaldo", "instalar", "ayuda"]]];
      body.innerHTML = G.map(([g, ks]) => `<div class="m-group"><h4>${g}</h4>${ks.filter(Boolean).filter((k) => k !== "instalar" || !standalone()).map((k) =>
        `<button class="m-row" type="button" data-action="${k}"><span class="ic">${svgI(k)}</span><span class="m-t"><b>${esc(ACTIONS[k])}</b><small>${esc(DESC[k] || "")}</small></span></button>`).join("")}</div>`).join("") + `<p class="sheet-note" style="text-align:center;opacity:.7">CAJA · versión 101${(() => { try { return JSON.parse(localStorage.getItem("caja-errlog") || "[]").length ? ` · <button type="button" class="linkish" data-errlog="1">Copiar informe de errores</button>` : ""; } catch (e) { return ""; } })()}</p>`;
    } else {
      $("sheetTitle").textContent = "Tus recuentos";
      body.innerHTML = libros.map((l) => {
        const c = l.id === activo ? cuentas.length : withLibro(l.id, () => cuentas.length);
        return `<button class="lib-row${l.id === activo ? " on" : ""}" type="button" data-libro="${esc(l.id)}"><b>${esc(l.nombre)}</b><small>${c} cuenta${c === 1 ? "" : "s"}</small></button>`;
      }).join("") + `<button class="lib-row add" type="button" data-action="nuevorecuento">+ Nuevo recuento</button>` +
        `<div class="sheet-note">Para renombrar o borrar uno, escribe por ejemplo “renombrar recuento Viaje a Cusco” o “borrar recuento Viaje”.</div>`;
    }
    $("sheet").hidden = false; $("scrim").hidden = false;
    $("plus").classList.toggle("on", kind === "acciones"); $("sheet").dataset.kind = kind;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
  }
  function closeSheet() {
    if ($("sheet").hidden) return;
    $("sheet").classList.remove("open"); $("scrim").classList.remove("open"); $("plus").classList.remove("on"); dropCompose();
    clearTimeout(sheetT); sheetT = setTimeout(() => { $("sheet").hidden = true; $("scrim").hidden = true; }, 220);
  }
  // Android "atrás": closes the open sheet or photo instead of leaving CAJA
  let backCheck = () => {};
  (function backButton() {
    let pushed = false, skip = 0, t = null;
    const lb = () => document.getElementById("lightbox");
    const overlay = () => !!lb() || (!$("sheet").hidden && $("sheet").classList.contains("open"));
    const inChat = () => vista === "chat" && cuentas.length > 0 && !matchMedia("(min-width: 960px)").matches;
    const isOpen = () => overlay() || inChat();
    const check = () => { clearTimeout(t); t = setTimeout(() => {
      const open = isOpen();
      if (open && !pushed) { pushed = true; try { history.pushState({ cajaOv: 1 }, ""); } catch (e) { pushed = false; } }
      else if (!open && pushed) { pushed = false; if (history.state && history.state.cajaOv) { skip++; try { history.back(); } catch (e) { skip--; } } }
    }, 280); };
    new MutationObserver(check).observe($("sheet"), { attributes: true, attributeFilter: ["class", "hidden"] });
    new MutationObserver(check).observe(document.body, { childList: true });
    backCheck = check;
    window.addEventListener("popstate", () => {
      if (skip > 0) { skip--; return; }
      if (!pushed) return;
      pushed = false;
      const l = lb(); if (l) { const c = l.querySelector("[data-lbclose]"); if (c) c.click(); else l.remove(); setTimeout(check, 400); return; }
      if (overlay()) { closeSheet(); setTimeout(check, 400); return; }
      if (inChat()) closeChat();
    });
  })();

  // ---------- interactivity ----------
  let showAlt = false, filterCat = null, keepScroll = false;
  const expanded = new Set();
  const buzz = (ms = 12) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  let sayIdx = 0, sayT = null;
  function sparkPoints(days) {
    const pts = [], now = new Date();
    for (let k = days - 1; k >= 0; k--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - k);
      const end = Math.min(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime(), Date.now());
      const bb = balances(end);
      pts.push({ d, v: sel === "all" ? cuentas.reduce((s, c) => s + toPEN(bb[c.id] || 0, c.moneda), 0) : bb[sel] || 0 });
    }
    return pts;
  }
  function switchAccount(dir) {
    if (cuentas.length < 2 || flow) return;
    const i = cuentas.findIndex((c) => c.id === sel);
    const next = cuentas[(i + dir + cuentas.length) % cuentas.length];
    const sm = document.querySelector(".sum-main");
    sm.classList.remove("slide-l", "slide-r"); void sm.offsetWidth; sm.classList.add(dir > 0 ? "slide-l" : "slide-r");
    filterCat = null; buzz(8); setSel(next.id);
    const card = document.querySelector(`.acard[data-id="${CSS.escape(next.id)}"]`); if (card) card.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }
  function chartSheet() {
    clearTimeout(sheetT); $("plus").classList.remove("on");
    if (!cuentas.length) return;
    const cur = accCur(sel), pts = sparkPoints(30);
    const W = 320, H = 150, pad = 10;
    const vs = pts.map((p) => p.v), min = Math.min(...vs), max = Math.max(...vs), span = max - min || 1;
    const xy = pts.map((p, i) => [i * (W / 29), H - pad - ((p.v - min) / span) * (H - 2 * pad)]);
    const line = xy.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const ms = monthStart(), cats = {};
    let tot = 0;
    for (const m of movs) if (m.tipo === "out" && m.cuenta === sel && m.ts >= ms) { cats[m.cat] = (cats[m.cat] || 0) + m.monto; tot += m.monto; }
    const rows = Object.entries(cats).sort((a, b) => b[1] - a[1]);
    $("sheet").dataset.kind = ""; $("sheetTitle").textContent = `${accName(sel)} · últimos 30 días`;
    $("sheetBody").innerHTML = `<div class="chart" id="chart" style="--acct:${accColor(sel)}">
        <div class="chart-tip" id="chartTip"></div>
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="Saldo de los últimos 30 días">
          <path class="c-area" d="${line} L${W} ${H} L0 ${H}Z"></path><path class="c-line" d="${line}"></path>
          <line class="c-cursor" id="chartCur" x1="${xy[29][0]}" x2="${xy[29][0]}" y1="0" y2="${H}"></line>
          <circle class="c-dot" id="chartDot" cx="${xy[29][0]}" cy="${xy[29][1]}" r="4"></circle>
        </svg>
        <div class="chart-ax"><span>${esc(pts[0].d.toLocaleDateString("es-PE", { day: "numeric", month: "short" }))}</span><span>Hoy</span></div>
      </div>
      <h4 class="sheet-h4">Gastos de este mes · ${esc(fmt(tot, cur))}</h4>
      ${rows.length ? rows.map(([k, v]) => `<button class="cat-pick" type="button" data-filtercat="${esc(k)}"><span>${catEmoji(k)} ${esc(k)}</span><b>${esc(fmt(v, cur))}</b><i style="width:${Math.max(4, (v / rows[0][1]) * 100).toFixed(1)}%"></i></button>`).join("") : `<p class="sheet-note">Aún no hay gastos este mes en ${esc(accName(sel))}.</p>`}
      <p class="sheet-note">Desliza el dedo sobre la gráfica para ver cada día. Toca una categoría para ver solo esos movimientos en el chat.</p>`;
    const chart = $("chart"), svg = chart.querySelector("svg");
    const show = (i) => {
      const [x, y] = xy[i]; $("chartCur").setAttribute("x1", x); $("chartCur").setAttribute("x2", x); $("chartDot").setAttribute("cx", x); $("chartDot").setAttribute("cy", y);
      const tip = $("chartTip"); tip.textContent = `${pts[i].d.toLocaleDateString("es-PE", { weekday: "short", day: "numeric", month: "short" })} · ${fmt(pts[i].v, cur)}`;
      tip.style.left = Math.min(Math.max((x / W) * 100, 18), 82) + "%";
    };
    const at = (ev) => { const r = svg.getBoundingClientRect(); return Math.round(Math.min(Math.max((ev.clientX - r.left) / r.width, 0), 1) * 29); };
    svg.addEventListener("pointermove", (ev) => show(at(ev)));
    svg.addEventListener("pointerdown", (ev) => { svg.setPointerCapture(ev.pointerId); show(at(ev)); });
    show(29);
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
  }

  // ---------- pro: monthly stats ----------
  const CAT_COL = { Comida: "#f6c14b", Transporte: "#7fb2ff", Mercado: "#6fe0c2", Servicios: "#d9c38a", Suscripciones: "#b9c6ff", Salidas: "#5f8dff", Compras: "#ffe3a3", Casa: "#9aa8ff", Salud: "#9fe8f2", Viajes: "#43cfe0", Gaming: "#7d86f0", "Educación": "#5fb8e8", Deudas: "#c7d4ea", Familia: "#fff0c9", Otros: "#8fa5c4" };
  function monthData(id, y, m, uptoDay) {
    const from = new Date(y, m, 1).getTime(), to = uptoDay ? new Date(y, m, uptoDay, 23, 59, 59, 999).getTime() : new Date(y, m + 1, 1).getTime() - 1;
    const out = {}, list = []; let gas = 0, ing = 0;
    for (const x of movs) if (x.cuenta === id && x.ts >= from && x.ts <= to && x.tipo !== "tr") {
      if (x.tipo === "out") { gas += x.monto; out[x.cat] = (out[x.cat] || 0) + x.monto; list.push(x); } else ing += x.monto;
    }
    return { gas, ing, cats: Object.entries(out).sort((a, b) => b[1] - a[1]), top: list.sort((a, b) => b.monto - a.monto).slice(0, 3) };
  }
  function donut(cats, total) {
    if (!total) return `<div class="donut empty"><span>Sin gastos aún</span></div>`;
    const r = 52, c = 2 * Math.PI * r; let off = 0;
    const segs = cats.map(([k, v]) => { const len = (v / total) * c; const s = `<circle cx="70" cy="70" r="${r}" fill="none" stroke="${CAT_COL[k] || "#a89a8a"}" stroke-width="22" stroke-dasharray="${Math.max(0, len - 2).toFixed(1)} ${(c - len + 2).toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}"/>`; off += len; return s; }).join("");
    return `<div class="donut"><svg viewBox="0 0 140 140"><g transform="rotate(-90 70 70)">${segs}</g></svg><span><b>${cats.length}</b>categorías</span></div>`;
  }
  // expenses sitting in "Otros" that the categorizer now understands (family names, taxi, learned people…)
  // what versions up to 33 picked by themselves (category names before keywords, list order): if a movement
  // still has exactly that, CAJA chose it, not the person, so it can be fixed ("taxi casa" was put in Casa)
  const OLD_CATS = ["Servicios", "Viajes", "Transporte", "Comida", "Mercado", "Casa", "Suscripciones", "Salud", "Salidas", "Compras", "Gaming", "Educación", "Deudas"];
  const OLD_W = { Servicios: "luz agua internet cable gas telefono celular recarga movistar claro entel bitel sedapal enel calidda plan", Viajes: "hotel hostal hospedaje airbnb vuelo vuelos avion aereo latam sky jetsmart booking tour excursion", Transporte: "taxi uber cabify didi indriver bus combi pasaje pasajes gasolina grifo metropolitano peaje cochera estacionamiento corredor", Comida: "menu almuerzo cena desayuno pizza pollo polleria chifa comida restaurante cafe rappi pedidosya ceviche hamburguesa lonche salchipapa delivery sanguche anticuchos kfc bembos", Mercado: "super supermercado mercado plaza vea tottus wong metro bodega abarrotes viveres makro mass", Casa: "alquiler renta depa departamento cuarto mantenimiento jato", Suscripciones: "netflix spotify disney hbo max prime youtube icloud chatgpt claude xbox playstation psn gamepass gpt openai claude canva office", Salud: "farmacia inkafarma mifarma doctor clinica medicina medicinas dentista seguro gimnasio gym smartfit proteina", Salidas: "cine chelas cerveza chela salida concierto juerga tono bar discoteca previa trago tragos karaoke teatro entrada entradas obra show", Compras: "ropa zapatillas polo regalo amazon falabella ripley oechsle saga aliexpress temu", Gaming: "juego juegos steam ps5 nintendo skins pase fortnite valorant", "Educación": "curso universidad libro libros pension matricula udemy platzi certificacion", Deudas: "tarjeta prestamo cuota deuda credito" };
  function oldCatOf(desc) {
    const ws = norm(desc).split(/[^a-z0-9ñ]+/);
    for (const k of Object.keys(limites || {})) if (ws.includes(norm(k))) return k;
    for (const c of OLD_CATS) if (ws.includes(norm(c))) return c;
    for (const c of OLD_CATS) if (OLD_W[c].split(" ").some((w) => ws.includes(w))) return c;
    return "Otros";
  }
  const reCands = () => movs.filter((x) => x.tipo === "out" && x.cat && !/^(Ingreso|Transferencia|Préstamo)$/.test(x.cat)).map((x) => {
    const d = x.desc || x.texto || "";
    if (x.cat !== "Otros" && x.cat !== oldCatOf(d)) return null;    // chosen by the person: never touched
    const c = catOf(d, "out"); return c !== x.cat && c !== "Otros" && c !== "Ingreso" ? { m: x, c } : null;
  }).filter(Boolean);
  const statsOpen = () => !$("sheet").hidden && $("sheet").classList.contains("open") && /^Estadísticas/.test($("sheetTitle").textContent);
  async function recatAll(btn) {
    const rc = reCands(); if (!rc.length) return;
    if (btn) { btn.disabled = true; btn.textContent = "Ordenando…"; }
    const before = rc.map((x) => ({ ...x.m }));
    for (const x of rc) await store.put({ ...x.m, cat: x.c });   // same id, only the category changes
    buzz(12); if (statsOpen()) statsSheet();
    toast(`Ordené ${rc.length} gasto${rc.length === 1 ? "" : "s"}`, async () => { for (const b of before) await store.put(b); if (statsOpen()) statsSheet(); });
  }
  // the month and today as plain text → WhatsApp (or any app) in one tap
  function resumenText() {
    const now = new Date(), y = now.getFullYear(), mo = now.getMonth(), m0 = new Date(y, mo, 1).getTime(), d0 = new Date(y, mo, now.getDate()).getTime();
    const ids = sel === "all" || !acc(sel) ? cuentas.map((c) => c.id) : [sel], one = ids.length === 1, cur = one ? accCur(ids[0]) : "PEN";
    const val = (m) => { const c = accCur(m.cuenta); return one ? m.monto : inSoles(m.monto, c) || 0; };
    let ing = 0, gas = 0; const cats = {}, hoy = [];
    for (const m of movs) {
      if (m.tipo === "tr" || !ids.includes(m.cuenta) || m.ts < m0) continue;
      const v = val(m); if (m.tipo === "in") ing += v; else { gas += v; cats[m.cat || "Otros"] = (cats[m.cat || "Otros"] || 0) + v; }
      if (m.ts >= d0) hoy.push(m);
    }
    const bal = balances(), L = [`*CAJA · ${cap(MESES_S[mo])} ${y}*${one ? " · " + accName(ids[0]) : ""}`, `Entró: ${fmt(ing, cur)}`, `Salió: ${fmt(gas, cur)}`];
    const top = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (top.length) L.push(`En qué: ${top.map(([k, v]) => `${k} ${fmt(v, cur)}`).join(" · ")}`);
    L.push("", `*Saldo${ids.length > 1 ? "s" : ""}*`, ...ids.map((id) => `${accName(id)}: ${fmt(bal[id] || 0, accCur(id))}`));
    if (hoy.length) L.push("", `*Hoy (${hoy.length})*`, ...hoy.sort((a, b) => a.ts - b.ts).slice(-12).map((m) => `${m.tipo === "in" ? "+" : "−"}${fmt(m.monto, accCur(m.cuenta))} ${m.desc || m.texto || ""}`.trim()));
    if (presupuesto > 0) L.push("", `Presupuesto: van ${fmt(gas, cur)} de ${fmt(presupuesto, cur)}`);
    return L.join("\n");
  }
  function shareResumen() {
    if (!cuentas.length) return say("Aún no tienes cuentas ni movimientos para resumir.");
    const t = resumenText();
    if (navigator.share) { window.__cajaExt = Date.now(); navigator.share({ text: t }).catch((e) => { if (e && e.name !== "AbortError") window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank", "noopener"); }); }
    else window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank", "noopener");
  }
  function statsSheet() {
    if (!cuentas.length || sel === "all") return say("Crea una cuenta primero y registra algunos movimientos para ver tus estadísticas.");
    const now = new Date(), y = now.getFullYear(), m = now.getMonth(), dom = now.getDate(), cur = accCur(sel);
    const M = monthData(sel, y, m), P = monthData(sel, m ? y : y - 1, m ? m - 1 : 11, dom);
    const diff = P.gas ? Math.round(((M.gas - P.gas) / P.gas) * 100) : null;
    const prom = M.gas / dom, left = daysLeft() - 1, saldo = totals(sel).saldo, proy = saldo - prom * left;
    const fijosPend = fijos.filter((f) => f.cuenta === sel && f.tipo === "out" && f.last !== ymKey() && !fijoPaid(f, ymKey())).reduce((a, f) => a + (f.cur && f.cur !== cur ? (convert(f.monto, f.cur, cur) || 0) : f.monto), 0);
    // last 6 months: income vs expenses (this account only, its own currency)
    const six = []; for (let k = 5; k >= 0; k--) { const d0 = new Date(y, m - k, 1); const D = monthData(sel, d0.getFullYear(), d0.getMonth()); six.push({ lab: MESES_S[d0.getMonth()].slice(0, 3), ing: D.ing, gas: D.gas, now: k === 0 }); }
    const sixMax = Math.max(1, ...six.map((x) => Math.max(x.ing, x.gas)));
    const yearTot = (yy, upto) => { let ing = 0, gas = 0; for (let mm = 0; mm < 12; mm++) { if (upto != null && mm > upto) break; const D = monthData(sel, yy, mm, upto != null && mm === upto ? dom : undefined); ing += D.ing; gas += D.gas; } return { ing, gas }; };
    const YA = yearTot(y, m), YP = yearTot(y - 1, m);
    // month-end balance for each of the last 6 months (evolution)
    const ev = []; for (let k = 5; k >= 0; k--) { const end = k === 0 ? Date.now() : new Date(y, m - k + 1, 1).getTime() - 1; ev.push({ lab: MESES_S[new Date(y, m - k, 1).getMonth()].slice(0, 3), v: balances(end)[sel] || 0 }); }
    const evMin = Math.min(0, ...ev.map((x) => x.v)), evMax = Math.max(1, ...ev.map((x) => x.v)), evSpan = evMax - evMin || 1;
    const evPts = ev.map((x, i) => [10 + i * 60, 86 - ((x.v - evMin) / evSpan) * 72]);
    const lims = Object.keys(limites).map((k) => ({ k, tope: limites[k], usado: spentInCat(k) }));
    const fxAll = fijos.filter((f) => f.cuenta === sel).sort((a, b) => a.dia - b.dia);
    const extra = `
      <h4 class="sheet-h4">Ingresos vs. gastos · últimos 6 meses</h4>
      <div class="bars6">${six.map((x) => `<div class="b6${x.now ? " now" : ""}"><div class="b6-cols"><i class="in" style="height:${((x.ing / sixMax) * 100).toFixed(1)}%" title="Entró ${esc(fmt(x.ing, cur))}"></i><i class="out" style="height:${((x.gas / sixMax) * 100).toFixed(1)}%" title="Salió ${esc(fmt(x.gas, cur))}"></i></div><small>${x.lab}</small></div>`).join("")}</div>
      <div class="b6-leg"><span><i class="in"></i>Entró</span><span><i class="out"></i>Salió</span><span class="tk-sub">Mayor mes: ${esc(fmt(sixMax, cur))}</span></div>
      <h4 class="sheet-h4">Evolución del saldo</h4>
      <svg class="evo" viewBox="0 0 320 100" aria-label="Saldo a fin de cada mes"><polyline points="${evPts.map((p) => p.join(",")).join(" ")}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${evPts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--accent)"/><text x="${p[0]}" y="99" text-anchor="middle">${ev[i].lab}</text>`).join("")}</svg>
      <div class="st-cards">
        <div class="st-card"><small>${y} hasta hoy</small><b class="in">+${esc(fmt(YA.ing, cur))}</b><b class="out">−${esc(fmt(YA.gas, cur))}</b><em>Ahorro ${esc(fmt(YA.ing - YA.gas, cur))}</em></div>
        <div class="st-card"><small>${y - 1} a la misma fecha</small><b class="in">+${esc(fmt(YP.ing, cur))}</b><b class="out">−${esc(fmt(YP.gas, cur))}</b><em>${YP.gas ? `Gastas ${YA.gas >= YP.gas ? "▲" : "▼"} ${Math.abs(Math.round(((YA.gas - YP.gas) / YP.gas) * 100))}% ${YA.gas >= YP.gas ? "más" : "menos"}` : "Sin datos del año pasado"}</em></div>
      </div>
      ${lims.length ? `<h4 class="sheet-h4">Presupuestos del mes</h4>${lims.map((x) => { const pc = x.usado / x.tope; return `<div class="st-lim${pc >= 1 ? " hot" : pc >= 0.8 ? " warn" : ""}"><span>${catEmoji(x.k)} ${esc(x.k)}</span><b>${esc(fmt(x.usado, cur))} / ${esc(fmt(x.tope, cur))}</b><i style="--w:${Math.min(100, pc * 100).toFixed(1)}%"></i><small>${pc >= 1 ? `Te pasaste por ${esc(fmt(x.usado - x.tope, cur))}` : `Quedan ${esc(fmt(x.tope - x.usado, cur))}`}</small></div>`; }).join("")}` : ""}
      ${fxAll.length ? `<h4 class="sheet-h4">Gastos recurrentes</h4>${fxAll.map((f) => { const paid = f.last === ymKey() || fijoPaid(f, ymKey()); return `<div class="st-top"><span>🔁 ${esc(f.nombre)}</span><small>día ${f.dia} · ${paid ? "✓ registrado" : f.dia <= dom ? "vencido" : "pendiente"}</small><b>${f.tipo === "out" ? "−" : "+"}${esc(fmt(f.monto, f.cur || cur))}</b></div>`; }).join("")}<div class="tk-sub">Al mes: ${esc(fmt(fxAll.filter((f) => f.tipo === "out").reduce((a, f) => a + (f.cur && f.cur !== cur ? (convert(f.monto, f.cur, cur) || 0) : f.monto), 0), cur))} en pagos fijos.</div>` : ""}`;
    clearTimeout(sheetT);
    $("sheetTitle").textContent = `Estadísticas · ${accName(sel)} · ${cap(MESES_S[m])}`; $("sheet").dataset.kind = "stats";
    $("sheetBody").innerHTML = `<div class="stats">
      <div class="st-row">${donut(M.cats, M.gas)}
        <div class="st-kpis">
          <div><small>Gastaste este mes</small><b class="out">${esc(fmt(M.gas, cur))}</b></div>
          <div><small>Te entró</small><b class="in">${esc(fmt(M.ing, cur))}</b></div>
          ${diff == null ? `<div><small>Balance del mes</small><b class="${M.ing - M.gas < 0 ? "out" : "in"}">${M.ing - M.gas < 0 ? "−" : "+"}${esc(fmt(Math.abs(M.ing - M.gas), cur))}</b></div>` : `<div><small>vs. mes pasado a esta fecha</small><b class="${diff > 0 ? "out" : "in"}">${diff > 0 ? "▲ " : "▼ "}${Math.abs(diff)}% ${diff > 0 ? "más" : "menos"}</b></div>`}
        </div></div>
      ${(() => { const rc = reCands(); if (!rc.length) return ""; const by = {}; rc.forEach((x) => (by[x.c] = (by[x.c] || 0) + 1)); return `<div class="st-fix"><span class="st-fix-i">✨</span><span><b>Puedo ordenar ${rc.length} gasto${rc.length === 1 ? "" : "s"} mal clasificado${rc.length === 1 ? "" : "s"}</b><small>${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${catEmoji(c)} ${esc(c)} ${n}`).join(" · ")}</small></span><button class="opt primary" type="button" data-recat="1">Ordenar</button></div>`; })()}
      <div class="st-legend">${M.cats.map(([k, v]) => `<button type="button" class="st-cat" data-filtercat="${esc(k)}"><i style="background:${CAT_COL[k] || "#a89a8a"}"></i><span>${catEmoji(k)} ${esc(k)}</span><b>${esc(fmt(v, cur))}</b><small>${Math.round((v / M.gas) * 100)}%</small></button>`).join("") || `<p class="sheet-note">Cuando registres gastos verás aquí en qué se te va la plata.</p>`}</div>
      <div class="st-cards">
        <div class="st-card"><small>Promedio diario</small><b>${esc(fmt(prom, cur))}</b></div>
        <div class="st-card"><small>A este ritmo, a fin de mes tendrás</small><b class="${proy - fijosPend < 0 ? "out" : ""}">${esc(fmt(proy - fijosPend, cur))}</b>${fijosPend ? `<em>incluye ${esc(fmt(fijosPend, cur))} de pagos fijos</em>` : ""}</div>
      </div>
      ${M.top.length ? `<h4 class="sheet-h4">Tus gastos más grandes</h4>${M.top.map((x) => `<div class="st-top"><span>${catEmoji(x.cat)} ${esc(x.desc || x.texto)}</span><small>${esc(new Date(x.ts).toLocaleDateString("es-PE", { day: "numeric", month: "short" }))}</small><b>${esc(fmt(x.monto, cur))}</b></div>`).join("")}` : ""}
      ${extra}
      <p class="sheet-note">Toca una categoría para ver solo esos movimientos en el chat. Cada cuenta se mide en su propia moneda, sin convertir.</p></div>`;
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
  }
  const MESES_S = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const ymKey = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");

  // ---------- pro: recurring payments ----------
  const prompted = new Set();
  // already registered this month (on this or another synced device)?
  const fijoPaid = (f, ym) => movs.some((m) => m.tipo === f.tipo && m.cuenta === f.cuenta && /\(pago fijo\)$/.test(m.texto || "") && norm(m.desc) === norm(f.nombre) && ymKey(new Date(m.ts)) === ym);
  function checkFijos() {
    if (!store || flow) return;
    const now = new Date(), ym = ymKey(now), last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    for (const f of fijos) {
      const key = activo + ":" + f.id + ":" + ym;
      if (f.last === ym || prompted.has(key) || now.getDate() < Math.min(f.dia, last) || !acc(f.cuenta) || fijoPaid(f, ym)) continue;
      prompted.add(key);
      const cur = f.cur || accCur(f.cuenta);
      say(`<div class="tk"><span class="tk-title">🔁 Toca ${esc(f.nombre)}</span><div class="tk-foot"><span>${f.tipo === "out" ? "Pago" : "Ingreso"} fijo del día ${f.dia}</span><b>${esc(fmt(f.monto, cur))}</b></div><div class="tk-foot"><span>Cuenta</span>${accTag(f.cuenta)}</div>` +
        `<div class="opts row"><button class="opt primary" type="button" data-fijook="${esc(f.id)}">Registrar</button><button class="opt" type="button" data-fijoskip="${esc(f.id)}">Este mes no</button></div></div>`);
    }
  }
  // a recurring payment's movement was removed: let CAJA ask for it again this month
  async function releaseFijo(m) {
    if (!/\(pago fijo\)$/.test(m.texto || "")) return;
    const ym = ymKey(new Date(m.ts));
    const f = fijos.find((x) => x.cuenta === m.cuenta && x.last === ym && norm(x.nombre) === norm(m.desc));
    if (!f) return;
    prompted.delete(activo + ":" + f.id + ":" + ym);
    await store.save({ fijos: fijos.map((x) => (x.id === f.id ? { ...x, last: "" } : x)) });
  }
  async function fijoDone(id, register) {
    const f = fijos.find((x) => x.id === id); if (!f) return;
    ephemeral = ephemeral.filter((e) => !(e.html || "").includes(`data-fijook="${id}"`));
    if (register && fijoPaid(f, ymKey())) { await store.save({ fijos: fijos.map((x) => (x.id === id ? { ...x, last: ymKey() } : x)) }); return say(`<b>${esc(f.nombre)}</b> ya estaba registrado este mes, así que no lo dupliqué.`); }
    await store.save({ fijos: fijos.map((x) => (x.id === id ? { ...x, last: ymKey() } : x)) });
    if (register) { buzz(15); await handle(`${f.nombre} (pago fijo)`, null, { cmd: "mov", tipo: f.tipo, monto: f.monto, cur: f.cur, desc: f.nombre, cat: f.cat || catOf(f.nombre, f.tipo), ids: [f.cuenta] }); }
    else say(`Ok, este mes no registro ${esc(f.nombre)}.`);
  }
  function fijosSheet() {
    clearTimeout(sheetT);
    $("sheet").dataset.kind = ""; $("sheetTitle").textContent = "Pagos fijos";
    const ym = ymKey();
    $("sheetBody").innerHTML = (fijos.length ? fijos.slice().sort((a, b) => a.dia - b.dia).map((f) => `<div class="fx-row"><span class="fx-day"><b>${f.dia}</b><small>día</small></span><span class="fx-t"><b>${esc(f.nombre)}</b><small>${accTag(f.cuenta)}<span style="flex-basis:100%">${f.last === ym ? "✓ registrado este mes" : "pendiente este mes"}</span></small></span><b class="fx-amt ${f.tipo}">${f.tipo === "out" ? "−" : "+"}${esc(fmt(f.monto, f.cur || accCur(f.cuenta)))}</b><button class="rc-more" type="button" data-fijodel="${esc(f.id)}" aria-label="Quitar pago fijo">✕</button></div>`).join("")
      : `<p class="sheet-note" style="font-size:14px;color:var(--ink)">Registra tus gastos o ingresos que se repiten cada mes (alquiler, internet, Netflix, sueldo…). Cuando llegue el día, CAJA te lo recordará para anotarlo con un toque.</p>`) +
      `<div class="opts" style="margin-top:12px"><button class="opt primary" type="button" data-action="nuevofijo">+ Nuevo pago fijo</button></div>`;
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
  }

  // ---------- backup: download everything / restore from a file ----------
  const preRestore = () => { try { const j = JSON.parse(localStorage.getItem("caja-pre-restore") || "null"); return j && j.docs ? j : null; } catch (e) { return null; } };
  // every voucher/album photo the data points to, as data: URLs (full + thumb), so a backup brings the photos too
  async function backupFotos(docs) {
    const keys = new Set(fotosT());
    for (const v of Object.values(docs)) { if (v && typeof v.foto === "string" && v.foto && !/^data:/.test(v.foto)) keys.add(v.foto); if (v && Array.isArray(v.fotos)) v.fotos.forEach((k) => typeof k === "string" && keys.add(k)); }
    const out = {}; let size = 0;
    for (const k of keys) {
      const r = await fotoGet(k).catch(() => null); if (!r || !r.full) continue;
      const full = typeof r.full === "string" ? r.full : await blobToData(r.full), thumb = r.thumb === r.full ? undefined : typeof r.thumb === "string" ? r.thumb : r.thumb ? await blobToData(r.thumb) : undefined;
      size += full.length + (thumb ? thumb.length : 0); if (size > 150e6) break;   // a very big album: keep the file manageable
      out[k] = thumb ? { full, thumb } : { full };
    }
    return out;
  }
  async function restoreFotos(pf) {
    let n = 0;
    for (const [k, v] of Object.entries(pf)) {
      if (!/^[\w-]{1,80}$/.test(k) || !v || typeof v.full !== "string" || !/^data:image\//.test(v.full)) continue;
      try {
        if (await fotoGetRaw(k)) { n++; continue; }      // already here: never replaced
        const blob = await (await fetch(v.full)).blob(), thumb = typeof v.thumb === "string" && /^data:image\//.test(v.thumb) ? await (await fetch(v.thumb)).blob() : blob;
        await fotoPut(k, { blob, thumb, ts: Date.now(), name: "respaldo" }); n++;
      } catch (e) {}
    }
    return n;
  }
  async function makeBackup() {
    const docs = localDocs(), fotos = await backupFotos(docs).catch(() => ({}));
    const nf = Object.keys(fotos).length;
    const blob = new Blob([JSON.stringify({ app: "CAJA", version: 1, fecha: new Date().toISOString(), docs, ...(nf ? { fotos } : {}) })], { type: "application/json" });
    return { blob, nf, name: `CAJA-respaldo-${today()}.json` };
  }
  const canShareFile = () => { try { return !window.claude && !!navigator.canShare && navigator.canShare({ files: [new File(["x"], "a.txt", { type: "text/plain" })] }); } catch (e) { return false; } };
  function backupSheet(preFile) {
    clearTimeout(sheetT);
    $("sheet").dataset.kind = ""; $("sheetTitle").textContent = "Respaldo de tus datos";
    const nMov = libros.reduce((a, l) => a + (l.id === activo ? movs.length : withLibro(l.id, () => movs.length)), 0);
    $("sheetBody").innerHTML = `<p class="sheet-note" style="font-size:14px;color:var(--ink);margin-top:0">Guarda una copia de todo: ${libros.length} recuento${libros.length === 1 ? "" : "s"}, sus cuentas, ${nMov} movimientos, deudas, pagos fijos y las fotos de tus vouchers. Te sirve si cambias de celular o de cuenta.</p>
      <div class="opts">${canShareFile() ? `<button class="opt primary" type="button" id="bkShare">Guardar en Drive, WhatsApp o correo</button>` : ""}<button class="opt${canShareFile() ? "" : " primary"}" type="button" id="bkDown">Descargar respaldo</button></div>
      ${canShareFile() ? `<p class="sheet-note" style="margin-top:4px">Lo más seguro: guárdalo en <b>Drive</b> o mándatelo por <b>WhatsApp</b>. Así sigue ahí aunque se borre el celular. Para restaurar, abre el archivo desde aquí.</p>` : ""}
      <p class="sheet-note" id="bkPrep"></p>
      <h4 class="sheet-h4">Restaurar</h4>
      <p class="sheet-note" style="margin-top:0">Elige un archivo de respaldo de CAJA (.json). Reemplaza todo lo que tienes ahora.</p>
      <label class="opt bk-lab">Elegir archivo<input type="file" id="bkFile" aria-label="Elegir archivo de respaldo"></label>
      <p class="sheet-note" id="bkMsg"></p>${preRestore() ? `<h4 class="sheet-h4">Copia automática</h4><p class="sheet-note" style="margin-top:0">Antes de tu última restauración (${esc(new Date(preRestore().fecha).toLocaleString("es-PE", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }))}) CAJA guardó tus datos de ese momento.</p><div class="opts"><button class="opt" type="button" id="bkUndo">Volver a los datos de antes de restaurar</button></div>` : ""}`;
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
    // built as soon as the sheet opens: sharing must start right after the tap, with the file already made
    let prep = makeBackup().catch(() => null);
    const doneMsg = (nf, size, where) => `Respaldo ${where}${nf ? ` con ${nf} foto${nf === 1 ? "" : "s"} de vouchers` : ""} (${(size / 1048576).toFixed(1)} MB).`;
    if ($("bkShare")) $("bkShare").onclick = async () => {
      const b0 = $("bkShare"); if (b0.disabled) return; b0.disabled = true; const lab = b0.textContent; b0.textContent = "Preparando…";
      const r = await prep; b0.disabled = false; b0.textContent = lab;
      if (!r) { prep = makeBackup().catch(() => null); $("bkMsg").textContent = "No pude preparar el respaldo. Intenta de nuevo."; return; }
      // Android only shares some file types: a .txt that holds the same backup (CAJA restores it the same way)
      const file = new File([r.blob], r.name.replace(/\.json$/, ".txt"), { type: "text/plain" });
      try {
        window.__cajaExt = Date.now();
        await navigator.share({ files: [file], title: "Respaldo de CAJA", text: `Respaldo de CAJA del ${new Date().toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" })}` });
        try { localStorage.setItem("caja-bk-last", String(Date.now())); } catch (e) {}
        $("bkMsg").textContent = doneMsg(r.nf, r.blob.size, "enviado") + " Si lo guardaste en Drive, ahí queda seguro.";
        render();
      } catch (e) {
        if (e && e.name === "AbortError") return;
        $("bkMsg").textContent = e && e.name === "NotAllowedError" ? "Toca otra vez el botón: ya está listo." : "Este equipo no dejó compartir el archivo. Usa “Descargar respaldo”.";
      }
    };
    $("bkDown").onclick = async () => {
      const b0 = $("bkDown"); if (b0.disabled) return; b0.disabled = true; const lab = b0.textContent; b0.textContent = "Preparando…";
      let r = await prep; if (!r) r = await makeBackup().catch(() => null);
      b0.disabled = false; b0.textContent = lab;
      if (!r) { $("bkMsg").textContent = "No pude preparar el respaldo. Intenta de nuevo."; return; }
      const { blob, nf, name } = r;
      let dl = null; try { dl = window.claude && window.claude.use ? await window.claude.use("downloads") : null; } catch (e) {}
      try {
        if (dl) await dl.save({ filename: name, data: blob });
        else if (!window.claude) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
        else throw { code: "unavailable" };
        $("bkMsg").textContent = doneMsg(nf, blob.size, "listo") + " Guárdalo en un lugar seguro.";
        try { localStorage.setItem("caja-bk-last", String(Date.now())); } catch (e) {}
        render();
      } catch (e) { if (e && e.code === "declined") return; $("bkMsg").textContent = "No se pudo descargar aquí. Ábrelo en el navegador o en una computadora."; }
    };
    if ($("bkUndo")) $("bkUndo").onclick = async () => {
      const pr = preRestore(); if (!pr) return;
      if ($("bkUndo").dataset.armed !== "1") { $("bkUndo").dataset.armed = "1"; $("bkUndo").textContent = "¿Seguro? Toca otra vez"; return; }
      try { await store.replaceAll(pr.docs); localStorage.setItem("caja-pre-restore", "null"); closeSheet(); say("Listo, volviste a tus datos de antes de restaurar."); }
      catch (e) { $("bkMsg").textContent = "No se pudo volver atrás (" + ((e && e.message) || "error") + ")."; }
    };
    let pendingDocs = null;
    const bkLoad = async (f) => {
      try {
        const j = JSON.parse((await f.text()).replace(/^\uFEFF/, "").trim());   // any file type: Android often labels .json as unknown
        if (!j || j.app !== "CAJA" || !j.docs || typeof j.docs !== "object") throw new Error("x");
        pendingDocs = j.docs; const pf = j.fotos && typeof j.fotos === "object" ? j.fotos : null;
        const n = Object.keys(j.docs).filter((k) => k.startsWith("m")).length, nf = pf ? Object.keys(pf).length : 0;
        $("bkMsg").innerHTML = `Respaldo del ${esc(new Date(j.fecha).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" }))} con ${n} movimientos${nf ? ` y ${nf} fotos` : ""}. <button class="opt primary" type="button" id="bkGo" style="margin-top:8px;width:100%">Reemplazar mis datos con este respaldo</button>`;
        $("bkGo").onclick = async () => {
          $("bkGo").textContent = "Restaurando…";
          try {
            try { localStorage.setItem("caja-pre-restore", JSON.stringify({ fecha: new Date().toISOString(), docs: localDocs() })); } catch (e) {}
            await store.replaceAll(pendingDocs);
            const got = pf ? await restoreFotos(pf).catch(() => 0) : 0;
            if (got) { fotoUrls.clear(); fotoMiss.clear(); render(); }
            closeSheet(); say((got ? `Restauré tu respaldo y ${got} foto${got === 1 ? "" : "s"} de vouchers. ✅` : "Restauré tu respaldo. ✅") + "\n<span class=\"tk-sub\">Si algo no cuadra, en Respaldo puedes volver a los datos de antes.</span>"); buzz(20);
          } catch (e) { $("bkGo").textContent = "Reemplazar mis datos con este respaldo"; $("bkMsg").insertAdjacentHTML("beforeend", `<br>No se pudo restaurar (${esc((e && e.message) || "error")}). Tus datos siguen como estaban.`); }
        };
      } catch (e) { $("bkMsg").textContent = "Ese archivo no es un respaldo de CAJA."; }
    };
    $("bkFile").onchange = () => { const f = $("bkFile").files[0]; if (f) bkLoad(f); };
    if (preFile) bkLoad(preFile);
  }
  // a CAJA backup (.json) dropped on the window, attached with the clip or picked anywhere: go straight to Restaurar
  const maybeBackup = (f) => f && (/json|text\/plain|octet-stream/i.test(f.type || "") || /\.(json|txt)$/i.test(f.name || "") || !f.type) && f.size < 30e6 && !/^image\/|pdf/i.test(f.type || "");
  async function isBackup(f) { try { const j = JSON.parse((await f.text()).replace(/^\uFEFF/, "").trim()); return !!(j && j.app === "CAJA" && j.docs); } catch (e) { return false; } }
  async function tryBackup(fs) {
    for (const f of [...fs]) if (maybeBackup(f) && await isBackup(f)) { closeSheet(); backupSheet(f); return true; }
    // a WhatsApp chat export or any .txt list → several movements at once
    const tx = [...fs].filter((f) => f && (/^text\/plain/.test(f.type || "") || /\.txt$/i.test(f.name || "")) && f.size < 5e6);
    if (tx.length) { let t = ""; for (const f of tx) { try { t += (await f.text()) + "\n"; } catch (e) {} } closeSheet(); bulkSheet(t); return true; }
    return false;
  }


  // ---------- an empty CAJA (new device, new web address): bring the data back in one tap ----------
  const noData = () => !cuentas.length && !libros.some((l) => (l.id === activo ? movs : withLibro(l.id, () => movs)).length);
  const recoverBox = () => `<div class="recover"><b>¿Ya usabas CAJA en otro lado?</b><span>Tus datos no se pasan solos a una dirección nueva. Recupéralos aquí:</span>
    <div class="rc-b"><button class="opt primary" type="button" data-recover="1">Restaurar mi respaldo</button><button class="opt" type="button" data-action="sincronizar">Sincronizar</button></div>
    <small>En la laptop también puedes arrastrar el archivo del respaldo a esta ventana.</small></div>`;
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-recover]"); if (!b) return; e.preventDefault(); e.stopPropagation(); closeSheet(); backupSheet(); setTimeout(() => { try { $("bkFile").click(); } catch (er) {} }, 60); }, true);
  // ---------- pro: search ----------
  function searchSheet() {
    clearTimeout(sheetT);
    $("sheet").dataset.kind = ""; $("sheetTitle").textContent = "Buscar movimientos";
    $("sheetBody").innerHTML = `<div class="code-in"><input id="srchIn" placeholder="Ej: menú, uber, sueldo, 120…" autocomplete="off" aria-label="Buscar"></div><div id="srchOut" class="srch-out"></div>`;
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); setTimeout(() => $("srchIn").focus(), 250); });
    const run = () => {
      const q = norm($("srchIn").value);
      const out = $("srchOut");
      if (q.length < 2) { out.innerHTML = `<p class="sheet-note">Escribe al menos 2 letras. Busco en todas las cuentas de ${esc(libro(activo).nombre)}.</p>`; return; }
      const hits = movs.filter((x) => norm(`${x.texto} ${x.desc} ${x.cat} ${num(x.monto)} ${accName(x.cuenta || x.desde)} ${x.op || ""}`).includes(q)).sort((a, b) => b.ts - a.ts).slice(0, 40);
      const per = {}; for (const x of hits) if (x.tipo === "out") per[x.cuenta] = (per[x.cuenta] || 0) + x.monto;
      const sumTxt = Object.entries(per).map(([id, v]) => `${accName(id)} ${fmt(v, accCur(id))}`).join(" · ");
      out.innerHTML = hits.length ? `<p class="sheet-note">${hits.length} resultado${hits.length === 1 ? "" : "s"}${sumTxt ? ` · gastos: ${esc(sumTxt)}` : ""}</p>` + `<div class="mv-g">${hits.map((x) => mvRow(x, true)).join("")}</div>` : `<p class="sheet-note">No encontré movimientos con “${esc($("srchIn").value)}”.</p>`;
    };
    $("srchIn").addEventListener("input", run); run();
  }

  // ---------- render ----------
  const color = (i) => `var(--c${(i % 6) + 1})`;
  // each account wears its bank's colour (Yape purple, BCP blue…); others take the palette in order
  const BRANDS = [[/yape/i, "#9a3fd6"], [/plin/i, "#16b8b0"], [/\bbcp\b|cr[eé]dito/i, "#2a6be8"], [/interbank|\bibk\b/i, "#14b866"], [/bbva|continental/i, "#2f86d6"], [/scotia/i, "#ec3c44"], [/banbif/i, "#00a3e0"], [/pichincha/i, "#f2b705"], [/efectivo|cash|billetera|bolsillo/i, "#3fcf8e"], [/d[oó]lar|usd/i, "#2bb673"], [/ahorro|alcanc/i, "#f5c242"], [/tarjeta|visa|master|amex|diners/i, "#ff8f6b"], [/negocio|tienda|bodega/i, "#f59e42"]];
  const acctColor = (c, i) => { const n = (c && c.nombre) || ""; for (const [rx, col] of BRANDS) if (rx.test(n)) return col; return color(i); };
  // v62: ícono según el tipo de cuenta (con el color de su banco en el aro)
  const ICO = {
    banco: '<path d="M3 10h18L12 4 3 10Z"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    cel: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v.01M18 14.5v.01"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 9.5h19M6 15h4"/>',
    ahorro: '<path d="M5 11a7 6 0 0 1 12-3.5h2.5v3l1.5 1v3l-2 .5-1.5 3H15v-2h-4v2H8.5l-1-3A6 6 0 0 1 5 11Z"/><path d="M10 6.5a3 3 0 0 1 4 0M15.5 11v.01"/>',
    usd: '<circle cx="12" cy="12" r="9"/><path d="M15 8.8c-.6-.8-1.7-1.3-3-1.3-1.8 0-3 .9-3 2.2 0 3 6 1.6 6 4.6 0 1.3-1.3 2.2-3 2.2-1.4 0-2.6-.6-3.2-1.5M12 5.5v13"/>',
    otra: '<path d="M4 7h16v12H4z"/><path d="M4 7l2-3h12l2 3M9 11h6"/>'
  };
  const accKind = (n) => /yape|plin|tunki|ligo|\bagora\b|billetera digital|bim\b/i.test(n) ? "cel" : /efectivo|cash|billetera|bolsillo|sencillo/i.test(n) ? "cash" : /tarjeta|visa|master|amex|diners|cr[eé]dito\b(?!.*bcp)/i.test(n) && !/\bbcp\b/i.test(n) ? "card" : /d[oó]lar|usd/i.test(n) ? "usd" : /ahorro|alcanc|chanchito|fondo/i.test(n) ? "ahorro" : /bcp|interbank|\bibk\b|bbva|continental|scotia|banbif|pichincha|naci[oó]n|mibanco|banco|caja\s|financiera|cuenta sueldo|sueldo/i.test(n) ? "banco" : null;
  const accIcon = (n) => { const k = accKind(n || ""); return k ? `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>` : null; };
  const paintMark = (el, nombre) => { const ic = accIcon(nombre); if (!ic) return false; el.innerHTML = ic; el.classList.add("has-ico"); return true; };
  const accColor = (id) => { const i = cuentas.findIndex((c) => c.id === id); return i < 0 ? "var(--faint)" : acctColor(cuentas[i], i); };
  const accTag = (id) => `<span class="acct-tag" style="--cc:${accColor(id)}">${esc(accName(id))}</span>`;
  let seenTs = Date.now(), freshTs = 0;
  function markFresh(ts) { freshTs = ts; setTimeout(render, 430); }
  let chatLimit = 50, keepBottomGap = null;
  function editMovSheet(id) {
    const m = movs.find((x) => x.id === id); if (!m) return;
    clearTimeout(sheetT);
    const isTr = m.tipo === "tr", d = new Date(m.ts), ymdv = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const catList = [...new Set([...CATS.map((c) => c.n), "Otros", m.cat].filter(Boolean))];
    $("sheet").dataset.kind = ""; $("sheetTitle").textContent = isTr ? "Editar transferencia" : "Editar movimiento";
    $("sheetBody").innerHTML = `<div class="ed-form">
      ${isTr ? `<p class="sheet-note" style="color:var(--ink)">${esc(accName(m.desde))} → ${esc(accName(m.hacia))}</p>` : `<label>Tipo<div class="ed-seg" id="edTipo"><button type="button" data-v="out" aria-pressed="${m.tipo === "out"}">Gasto</button><button type="button" data-v="in" aria-pressed="${m.tipo === "in"}">Ingreso</button></div></label>
      <label>Descripción<input class="ed-in" id="edDesc" value="${esc(m.desc || "")}" maxlength="60"></label>`}
      <label>Monto (${esc(SYM[accCur(isTr ? m.desde : m.cuenta)])})<input class="ed-in" id="edMonto" type="number" inputmode="decimal" step="0.01" min="0.01" value="${(+m.monto).toFixed(2)}"></label>
      ${isTr ? "" : `<div class="v-row2"><label>Categoría<select class="ed-in" id="edCat">${["Ingreso", ...catList.filter((c) => c !== "Ingreso")].map((c) => `<option${c === m.cat ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
      <label>Cuenta<select class="ed-in" id="edCuenta">${cuentas.map((c) => `<option value="${esc(c.id)}"${c.id === m.cuenta ? " selected" : ""}>${esc(c.nombre)} (${c.moneda === "USD" ? "US$" : "S/"})</option>`).join("")}</select></label></div>`}
      <div class="v-row2"><label>Fecha<input class="ed-in" id="edFecha" type="date" value="${ymdv}" max="${today()}"></label>
      <label>N° de operación<input class="ed-in" id="edOp" inputmode="numeric" maxlength="30" value="${esc(m.op || "")}" placeholder="Opcional"></label></div>
      ${m.foto ? `<p class="sheet-note">🧾 La foto del voucher se mantiene.</p>` : ""}
      <p class="sheet-note" id="edMsg"></p>
      <div class="opts row"><button class="opt" type="button" id="edCancel">Cancelar</button><button class="opt primary" type="button" id="edSave">Guardar cambios</button></div></div>`;
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
    if ($("edTipo")) $("edTipo").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; $("edTipo").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); if (b.dataset.v === "in") $("edCat").value = "Ingreso"; else if ($("edCat").value === "Ingreso") $("edCat").value = catOf($("edDesc").value, "out"); };
    $("edCancel").onclick = closeSheet;
    $("edSave").onclick = async () => {
      const monto = Math.round(parseFloat(String($("edMonto").value).replace(",", ".")) * 100) / 100;
      if (!(monto > 0)) { $("edMsg").textContent = "El monto tiene que ser mayor que 0."; return; }
      const f = $("edFecha").value; if (!f) { $("edMsg").textContent = "Elige la fecha."; return; }
      const [yy, mm, dd] = f.split("-").map(Number), nd = new Date(m.ts); nd.setFullYear(yy, mm - 1, dd);
      let ts = Math.min(nd.getTime(), Date.now()); while (ts !== m.ts && movs.some((x) => x.ts === ts)) ts += 1;
      const next = { ...m, ts, monto, op: $("edOp").value.trim().replace(/\s+/g, "") };
      delete next.id;
      const dupOp = findOp(next.op, m.id);
      if (dupOp && $("edSave").dataset.okdup !== "1") { $("edSave").dataset.okdup = "1"; $("edMsg").textContent = `Ese N° de operación ya está en “${dupOp.desc || "otro movimiento"}”. Toca otra vez para guardar igual.`; return; }
      if (isTr) { if (m.montoDest != null && m.monto) next.montoDest = Math.round(m.montoDest * (monto / m.monto) * 100) / 100; }
      else {
        const tipo = $("edTipo").querySelector('[aria-pressed="true"]').dataset.v, desc = cap($("edDesc").value.trim()) || m.desc;
        const cuenta = $("edCuenta").value, cat = tipo === "in" ? "Ingreso" : $("edCat").value === "Ingreso" ? catOf(desc, "out") : $("edCat").value;
        Object.assign(next, { tipo, desc, cat, cuenta });
        if (m.orig && (cuenta !== m.cuenta || monto !== m.monto)) next.orig = null;
      }
      $("edSave").textContent = "Guardando…";
      // the new version is saved first: if the connection drops in between, nothing is lost (at worst a copy remains)
      window.parent.NIDO.movCambia(m.id, await store.add(next)); await store.remove(m.id); closeSheet(); buzz(15);
      say(`Movimiento actualizado: <b>${esc(next.desc || "Transferencia")}</b> ${esc(fmt(next.tipo === "out" ? -monto : monto, accCur(next.cuenta || next.desde)))} · ${esc(new Date(ts).toLocaleDateString("es-PE", { day: "numeric", month: "short" }))}. Los saldos se recalcularon.`);
    };
  }
  function setSel(id) {
    if (flow && id !== sel) { const t0 = flow.t0 || 0, old = sel; ephemeral = ephemeral.filter((e) => !(e.ts >= t0 && (e.acc === old || e.acc === undefined))); flow = null; $("entrada").placeholder = "Ej: pagué 18 de menú"; }
    chatLimit = 50; sel = id; try { localStorage.setItem("caja-sel", id); } catch (e) {} render(); }
  // short label on narrow phones so the header never fights with its buttons
  const syncShort = (kind, text) => kind === "local" ? (/sincronizar/.test(text) ? "Sincronizar" : "Este equipo") : /Guardando/.test(text) ? "Guardando…" : /Sin internet|Sin conexión/.test(text) ? "Sin conexión" : /permiso/.test(text) ? "Revisar llave" : kind === "on" ? "Sincronizado" : text;
  function setSync(kind, text) { const s = $("sync"); s.className = "sync " + kind; s.textContent = text; s.dataset.short = syncShort(kind, text); s.title = text; }
  function setLibro(id) {
    syncActive(); activo = id; loadActive(); sel = "all"; chatLimit = 50; ephemeral = []; pendingText = null; flow = null;
    try { localStorage.setItem("caja-libro", id); } catch (e) {}
    render();
  }
  function shortDate(f) { if (!f) return ""; const [y, m, d] = f.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("es-PE", { day: "numeric", month: "short" }); }
  function drawSpark() {
    const svg = $("spark");
    if (!cuentas.length) { svg.innerHTML = ""; $("sparkCap").textContent = ""; return; }
    const pts = [], now = new Date();
    const mine = movs.filter((m) => sel === "all" || touches(m, sel));
    const first = mine.length ? Math.min(...mine.map((m) => m.ts)) : Date.now();
    const span0 = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(new Date(first).getFullYear(), new Date(first).getMonth(), new Date(first).getDate())) / 864e5) + 1;
    const nDays = Math.max(7, Math.min(30, span0 + 1));
    for (let k = nDays - 1; k >= 0; k--) {
      const end = Math.min(new Date(now.getFullYear(), now.getMonth(), now.getDate() - k, 23, 59, 59, 999).getTime(), Date.now());
      const bb = balances(end);
      pts.push(sel === "all" ? cuentas.reduce((s, c) => s + toPEN(bb[c.id] || 0, c.moneda), 0) : bb[sel] || 0);
    }
    const min = Math.min(...pts), max = Math.max(...pts), span = max - min;
    const W = 104, H = 38, pad = 4;
    const xy = pts.map((v, i) => [i * (W / (pts.length - 1)), span ? H - pad - ((v - min) / span) * (H - 2 * pad) : H / 2]);
    const line = xy.map((p, i) => { if (!i) return "M" + p[0].toFixed(1) + " " + p[1].toFixed(1); const q = xy[i - 1], mx = ((q[0] + p[0]) / 2).toFixed(1); return `C${mx} ${q[1].toFixed(1)} ${mx} ${p[1].toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`; }).join(" ");
    const [lx, ly] = xy[xy.length - 1];
    try { const dv = pts[pts.length - 1] - pts[0], cc = sel === "all" ? "PEN" : accCur(sel);
      $("sparkCap").innerHTML = `<span>Últimos ${nDays} días</span><b class="${dv > 0.004 ? "up" : dv < -0.004 ? "down" : ""}">${Math.abs(dv) < 0.005 ? "Sin cambios" : (dv > 0 ? "▲ +" : "▼ −") + esc(fmt(Math.abs(dv), cc))}</b>`; } catch (e) {}
    svg.innerHTML = `<defs><linearGradient id="spG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--gold, var(--acct, #ffc83d));stop-opacity:.34"/><stop offset="1" style="stop-color:var(--acct, #ffc83d);stop-opacity:0"/></linearGradient></defs><line class="base" x1="0" x2="${W}" y1="${H - .5}" y2="${H - .5}"></line><path class="area" d="${line} L${W} ${H} L0 ${H}Z"></path><path class="lineS" d="${line}"></path><circle class="end" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="2.6"></circle>`;
  }
  // balance counts up/down to the new value
  let shown = null, shownCur = null, countRaf = 0;
  function paintBig(v, cur) {
    const big = $("saldo"); big.textContent = "";
    const c = document.createElement("span"); c.className = "cur"; c.textContent = (v < 0 ? "−" : "") + SYM[cur];
    const t = num(Math.abs(v)), k = t.lastIndexOf(".");
    if (k > 0) { const d = document.createElement("span"); d.className = "dec"; d.textContent = t.slice(k); big.append(c, document.createTextNode(t.slice(0, k)), d); }
    else big.append(c, document.createTextNode(t));
    big.classList.toggle("neg", v < 0);
  }
  function countTo(target, cur) {
    if (shown === null || shownCur !== cur || matchMedia("(prefers-reduced-motion: reduce)").matches) { shown = target; shownCur = cur; cancelAnimationFrame(countRaf); return paintBig(target, cur); }
    if (Math.abs(target - shown) < 0.005) return paintBig(target, cur);
    const from = shown, t0 = performance.now(), dur = 650;
    { const sc = document.querySelector(".summary .sum-main"); if (sc) { sc.classList.remove("bump", "up", "down"); void sc.offsetWidth; sc.classList.add("bump", target > from ? "up" : "down"); setTimeout(() => sc.classList.remove("bump", "up", "down"), 900); } }
    cancelAnimationFrame(countRaf);
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      shown = from + (target - from) * e; paintBig(shown, cur);
      if (k < 1) countRaf = requestAnimationFrame(step); else { shown = target; paintBig(target, cur); }
    };
    countRaf = requestAnimationFrame(step);
  }
  function renderSummary() {
    const T = totals(sel);
    const empty = !cuentas.length;
    // v54: the bar shows the app's name; the recount's name only when there are several
    { const bn = $("bookName"); bn.textContent = wideMQ.matches ? "CAJA" : vista === "chat" && !empty ? accName(sel) : vista === "movs" ? "Historial" : vista === "vou" ? "Vouchers" : vista === "ana" ? "Análisis" : "CAJA"; if (libros.length > 1 && bn.textContent === "CAJA") { const sm2 = document.createElement("small"); sm2.className = "bk-sub"; sm2.textContent = " · " + ((libro(activo) || {}).nombre || "Recuento"); bn.append(sm2); } }
    $("heroLabel").textContent = empty ? "Aún no tienes cuentas" : accName(sel);
    const sm = $("summary");
    sm.style.setProperty("--acct", empty ? "var(--accent)" : accColor(sel));
    $("app").style.setProperty("--acct", empty ? "var(--accent)" : accColor(sel));
    sm.classList.toggle("empty", empty);
    const alt = showAlt && rate() && !empty;
    const dv = alt ? (T.cur === "PEN" ? T.saldo / rate() : T.saldo * rate()) : T.saldo, dc = alt ? (T.cur === "PEN" ? "USD" : "PEN") : T.cur;
    $("saldo").title = rate() ? "Toca para ver en " + (dc === "PEN" ? "dólares" : "soles") : "";
    if (empty) { shown = null; paintBig(0, T.cur); } else countTo(dv, dc);
    drawSpark();
    try { tarChatPinta(); } catch (e) { logErr(e); }
    const daily = $("daily");
    if (empty) daily.innerHTML = noData() ? `<span class="d-note">¿Ya usabas CAJA? <button type="button" class="linkish" data-recover="1">Recupera tus datos</button></span>` : `<span class="d-note">Crea tu primera cuenta para empezar</span>`;
    else {
      const ms = monthStart(); let mi = 0, mo = 0;
      for (const m of movs) { if (m.ts < ms || m.cuenta !== sel) continue; if (m.tipo === "in") mi += m.monto; else if (m.tipo === "out") mo += m.monto; }
      const fs = (v) => (Math.abs(v) >= 10000 ? SYM[T.cur] + " " + Math.round(Math.abs(v)).toLocaleString("en-US") : fmt(Math.abs(v), T.cur));
      daily.innerHTML = `<span class="d in" title="Entró este mes"><small><i>↓</i> Entró este mes</small><b>${mi ? "+" : ""}${esc(fs(mi))}</b></span><span class="d out" title="Salió este mes"><small><i>↑</i> Salió este mes</small><b>${mo ? "−" : ""}${esc(fs(mo))}</b></span>`;
    }
    const tcb = $("tc"), stale = !tc || tc.fecha !== today();
    tcb.hidden = !hasUSD();
    tcb.classList.toggle("stale", stale);
    tcb.textContent = rate() ? `TC ${rate().toFixed(3)}${stale ? " · " + shortDate(tc.fecha) : ""}` : "Poner TC";
    // laptop side panel: where the money went this month (selected account)
    const mb = $("mesBox");
    if (empty) mb.hidden = true;
    else {
      const ms = monthStart(), by = new Map(); let tot = 0, n = 0;
      for (const m of movs) { if (m.ts < ms || m.cuenta !== sel || m.tipo !== "out") continue; by.set(m.cat, (by.get(m.cat) || 0) + m.monto); tot += m.monto; n++; }
      const top = [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5), mx = top.length ? top[0][1] : 1;
      mb.hidden = false;
      mb.innerHTML = `<div class="mes-h"><b>Este mes en ${esc(accName(sel))}</b><small>${n} gasto${n === 1 ? "" : "s"}</small></div>` +
        (top.length ? top.map(([c, v]) => `<div class="mes-r"><span class="mes-e" style="--cat:${catTono(c)}">${catIco(c)}</span><span class="mes-n">${esc(c)}</span><b>${esc(fmt(v, T.cur))}</b><span class="mes-b"><i style="width:${Math.max(4, Math.round(v / mx * 100))}%"></i></span></div>`).join("") +
          `<button type="button" class="mes-more" data-action="estadisticas">Ver estadísticas →</button>` : `<p class="mes-empty">Sin gastos este mes. 🎉</p>`);
    }
    // account pills
    const bal = balances();
    const cards = $("tabs"); cards.textContent = "";
    cuentas.forEach((a, i) => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "acard"; el.dataset.id = a.id; el.style.setProperty("--cc", acctColor(a, i));
      const ic = document.createElement("span"); ic.className = "ac-ic"; const wd = a.nombre.trim().split(/\s+/).filter((w) => /^[\p{L}\d]/u.test(w)); ic.textContent = ((wd[0] || "•")[0] + (wd[1] ? wd[1][0] : "")).toUpperCase(); paintMark(ic, a.nombre); ic.setAttribute("aria-hidden", "true"); el.append(ic);
      el.setAttribute("aria-pressed", String(sel === a.id));
      const n = document.createElement("span"); n.className = "ac-n"; n.textContent = a.nombre;
      const v = document.createElement("span"); v.className = "ac-bal" + ((bal[a.id] || 0) < 0 ? " neg" : ""); v.textContent = fmt(bal[a.id] || 0, a.moneda);
      el.append(n, v); cards.append(el);
    });
    const add = document.createElement("button"); add.type = "button"; add.className = "acard add"; add.dataset.action = "nuevacuenta"; add.setAttribute("aria-label", "Nueva cuenta"); add.innerHTML = `<span class="ac-plus">+</span><span>${empty ? "Crear cuenta" : "Nueva cuenta"}</span>`; cards.append(add);
  }
  function renderChips() {
    $("summary").classList.toggle("collapsed", vista === "chat" && (collapsedPref() || !!flow || !cuentas.length));
    const chips = $("chips"), keep = chips.scrollLeft, frag = document.createDocumentFragment();
    const add = (html, attrs, cls = "") => { const b = document.createElement("button"); b.type = "button"; b.className = "chip " + cls; b.innerHTML = html; for (const [k, v] of Object.entries(attrs)) b.dataset[k] = v; frag.append(b); };
    const commit = () => {
      const sig = [...frag.children].map((b) => b.className + "|" + b.textContent + "|" + JSON.stringify(b.dataset)).join("¦");
      if (chips.dataset.sig === sig) return;           // nothing changed: keep the row (and where you scrolled) as it is
      chips.dataset.sig = sig; chips.textContent = ""; chips.append(frag); chips.scrollLeft = keep;
    };
    if (flow) { add(svgI("x") + "Cancelar", { cancel: "1" }, "cancel"); return commit(); }
    if (window.__cajaInstall && window.__cajaInstall()) add(svgI("down", 2) + "Instalar app", { install: "1" }, "install");
    if (filterCat) add(`${catEmoji(filterCat)} Solo ${esc(filterCat.toLowerCase())} · ver todo ✕`, { clearfilter: "1" }, "filter");
    const list = cuentas.length ? [] : ["nuevacuenta", "recuentos", "ayuda"];
    const SHORT = { gasto: "Gasto", ingreso: "Ingreso", voucher: "Voucher", transferir: "Transferir", estadisticas: "Estadísticas", fijos: "Pagos fijos", nuevacuenta: "Crear cuenta", recuentos: "Recuentos", ayuda: "Ayuda" };
    list.forEach((k) => add(svgI(k) + `<span>${esc(SHORT[k] || ACTIONS[k])}</span>`, { action: k }, k));
    commit();
  }
  function optsHtml(it) {
    if (!it.opts || !it.opts.length) return "";
    const live = flow && flow.step === it.step;
    return `<div class="opts ${it.layout}${live ? "" : " stale"}">` + it.opts.map((o, i) =>
      `<button class="opt${o.primary ? " primary" : ""}${it.chosen === i ? " chosen" : ""}" type="button" data-opt="${i}" data-step="${it.step}"${live ? "" : " disabled"}><span>${esc(o.label)}</span>${o.sub ? `<small>${esc(o.sub)}</small>` : ""}</button>`).join("") + `</div>`;
  }
  const TICK1 = '<svg viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m2.5 6 3 3 6-7"/></svg>';
  const TICK2 = '<svg viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m1 6 3 3 6-7M7.5 8.5 8 9l6-7"/></svg>';
  function tickHtml(id, pend) {
    if (!id) return "";
    if (!syncInfo.ids) return `<span class="tick" title="Guardado en este equipo">${TICK1}</span>`;
    return pend.has(id) ? `<span class="tick" title="Guardado · sincronizando">${TICK1}</span>` : `<span class="tick ok" title="Sincronizado">${TICK2}</span>`;
  }
  let lastAct = 0, unread = 0;
  const nearBottom = () => { const c = $("chat"); return c.scrollHeight - c.scrollTop - c.clientHeight < 160; };
  function paintToBottom() { const tb = $("toBottom"); tb.hidden = nearBottom(); $("tbN").textContent = unread ? String(unread) : ""; if (tb.hidden) unread = 0; }
  // a drawing error must never freeze CAJA: log it and keep going
  function render() { try { renderRaw(); } catch (e) { logErr(e); } try { fitAll(); } catch (e) {} try { if (cuentas.length) lowWatch(); } catch (e) {} }
  // big amounts shrink to fit instead of being cut ("S/ 1,647....")
  function fitEl(el, min) {
    if (!el || !el.offsetParent) return; el.style.fontSize = "";
    let fs = parseFloat(getComputedStyle(el).fontSize) || 16, n = 0;
    while (el.scrollWidth > el.clientWidth + 1 && fs > min && n++ < 24) { fs -= 1; el.style.fontSize = fs + "px"; }
  }
  function fitAll() { fitEl($("saldo"), 18); document.querySelectorAll(".mv-sum b, .h-hero-amt, .acc-c b").forEach((el) => fitEl(el, 11)); }
  window.addEventListener("resize", () => { clearTimeout(window.__fitT); window.__fitT = setTimeout(fitAll, 150); });
  const dayLabs = new Map();      // "Lunes, 3 de noviembre" costs a lot to format: once per day, not per message
  const dayLab = (dd) => { const k = dd.getFullYear() * 400 + dd.getMonth() * 32 + dd.getDate(); let v = dayLabs.get(k); if (!v) { v = dd.toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long" }).replace(/^./, (c) => c.toUpperCase()); dayLabs.set(k, v); } return v; };
  const wideMQ = matchMedia("(min-width: 960px)");
  try { wideMQ.addEventListener("change", () => render()); } catch (e) {}
  function chatWhen(ts) {
    const d = new Date(ts), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const k = Math.round((t0 - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    return k <= 0 ? hhmm(ts) : k === 1 ? "Ayer" : k < 7 ? d.toLocaleDateString("es-PE", { weekday: "long" }) : d.toLocaleDateString("es-PE", { day: "numeric", month: "short", year: d.getFullYear() !== t0.getFullYear() ? "2-digit" : undefined });
  }
  function openChat(id) {
    if (flow && id && id !== sel) endFlow();
    if (id && acc(id)) { chatLimit = 50; sel = id; try { localStorage.setItem("caja-sel", id); } catch (e) {} }
    filterCat = null; buzz(8); setVista("chat", true); chatDesde = 0;
    const c = $("chat"); requestAnimationFrame(() => { c.scrollTop = c.scrollHeight; });
  }
  function closeChat() { if (flow) { const t0 = flow.t0 || 0; ephemeral = ephemeral.filter((e) => !(e.ts >= t0 && (e.acc === sel || e.acc === undefined))); endFlow(); } filterCat = null; setVista("inicio"); }
  function renderRaw() {
    $("bookPill").classList.toggle("solo", libros.length < 2); $("bookPill").setAttribute("aria-label", libros.length < 2 ? "Respaldo y sincronización" : "Cambiar de recuento");
    if (sel !== "all" && !acc(sel)) sel = "all";
    if (sel === "all" && cuentas.length) { let u = ""; try { u = localStorage.getItem("caja-sel") || ""; } catch (e) {} sel = acc(u) ? u : cuentas[0].id; }
    renderSummary(); renderChips();
    // v51: one conversation per account. Bot messages belong to the chat where they were said.
    for (const e of ephemeral) if (e.acc === undefined) e.acc = sel;
    // laptop: accounts on the left, the chosen account's chat on the right (no separate list screen)
    const multi = cuentas.length >= 2;
    $("app").dataset.multi = multi ? "1" : ""; $("app").dataset.cta = cuentas.length ? "1" : "";
    backCheck();
    // the chat is hidden on Inicio and Movimientos: rebuild it only when it's shown (setVista renders again)
    if (vista !== "chat" && $("chat").childElementCount) { if (store && !flow) setTimeout(checkFijos, 0); renderVista(); return; }
    const items = [];
    const mine = movs.filter((m) => (sel === "all" || touches(m, sel)) && (!filterCat || m.cat === filterCat)).sort((a, b) => a.ts - b.ts);
    const older = Math.max(0, mine.length - chatLimit);
    for (const m of older ? mine.slice(older) : mine) {
      items.push({ ts: m.ts, who: "me", id: m.id, html: m.foto ? fotoBubble(m) + `<span class="v-cap">${esc(m.texto)}</span>` : esc(m.texto), photo: !!m.foto });
      items.push({ ts: m.ts + 0.5, who: "bot", html: movReply(m), pending: m.ts === freshTs && Date.now() - freshTs < 420 });
    }
    const firstTs = older ? mine[older].ts : -Infinity;
    const firstAcc = cuentas.length ? cuentas[0].id : null, notaAcc = (n) => (n.cuenta && acc(n.cuenta) ? n.cuenta : firstAcc);
    if (!filterCat) for (const n of notas) if (n.ts >= firstTs && (!multi || notaAcc(n) === sel)) items.push({ ts: n.ts, who: "me", id: n.id, html: notaHtml(n), photo: n.fotos.length > 0, nota: n.id });
    for (const e of ephemeral) if (!multi || e.acc === sel || e.acc === "all" || !acc(e.acc)) items.push(e);
    items.sort((a, b) => a.ts - b.ts);
    const L = libro(activo);
    const menu = `<div class="opts grid menu">${["gasto", "ingreso", "voucher", "transferir"].map((k) =>
      `<button class="opt" type="button" data-action="${k}"><span class="ic">${svgI(k)}</span><span>${esc(ACTIONS[k])}</span></button>`).join("")}</div>`;
    const multiW = cuentas.length >= 2 && acc(sel);
    let html = multiW ? `<div class="row"><div class="msg bot welcome"><b>Chat de ${esc(acc(sel).nombre)}</b>Lo que escribas o fotografíes aquí se registra en <b class="w-acc">${esc(acc(sel).nombre)}</b>. Ejemplos: <i>“pagué 18 de menú”</i>, <i>“me pagaron 1800”</i>, <i>“ayer taxi 12”</i>.${menu}</div></div>` : `<div class="row"><div class="msg bot welcome"><b>Hola, soy CAJA.</b>Escríbeme como en un chat: <i>“pagué 18 de menú con BCP”</i>, <i>“me pagaron 1800”</i>, <i>“ayer taxi 12”</i>. También puedes mandarme fotos de tus vouchers.${menu}${noData() ? recoverBox() : ""}</div></div>`;
    if (older) html += `<div class="older"><button class="older-btn" type="button" data-older="1">Ver ${Math.min(older, 100)} movimientos anteriores <small>(${older} en total)</small></button></div>`;
    let lastDay = "", prev = "bot", fresh = 0;
    let maxTs = seenTs;
    const pend = syncInfo.ids ? syncInfo.ids() : null;
    for (const it of items) {
      const dd = new Date(it.ts), t0 = new Date(); t0.setHours(0, 0, 0, 0);
      const diff = Math.round((new Date(dd.getFullYear(), dd.getMonth(), dd.getDate()) - t0) / 864e5);
      const day = diff === 0 ? "Hoy" : diff === -1 ? "Ayer" : dayLab(dd);
      if (day !== lastDay) { html += `<div class="day">${esc(day)}</div>`; lastDay = day; prev = ""; }
      const anim = it.ts > seenTs ? " enter" : "";
      if (anim && !it.pending) fresh++;
      if (it.who === "me") html += `<div class="row me${it.id && !it.photo && !it.nota ? " mov" : ""}${anim}${prev === "me" ? " cont" : ""}"${it.id ? ` data-id="${esc(it.id)}"` : ""}><div class="msg me${it.photo ? " photo" : ""}${it.nota ? " nota" : ""}">${it.html}<span class="meta">${it.nota ? `<button class="n-more" type="button" data-nota="${esc(it.nota)}" aria-label="Opciones del mensaje">${svgI("more", 2.4)}</button>` : ""}${esc(hhmm(it.ts))}${tickHtml(it.id, pend)}</span></div></div>`;
      else {
        const body = it.pending ? `<span class="typing"><i></i><i></i><i></i></span>` : `${it.html}${optsHtml(it)}<span class="meta">${esc(hhmm(it.ts))}</span>`;
        html += `<div class="row${anim}${prev === "bot" ? " cont" : ""}"><div class="msg bot">${body}</div></div>`;
      }
      if (!it.pending) maxTs = Math.max(maxTs, it.ts);
      prev = it.who;
    }
    const chat = $("chat");
    const prevTop = chat.scrollTop, stick = nearBottom() || Date.now() - lastAct < 2500;
    chat.innerHTML = html;
    seenTs = maxTs;
    hydrateFotos(chat);
    if (keepBottomGap != null) { chat.scrollTop = chat.scrollHeight - keepBottomGap; keepBottomGap = null; keepScroll = false; }
    else if (keepScroll) { chat.scrollTop = prevTop; keepScroll = false; }
    else if (stick) chat.scrollTop = chat.scrollHeight;
    else { chat.scrollTop = prevTop; unread += fresh; }        // reading older messages: don't yank the view, count what arrived
    paintToBottom();
    if (store && !flow) setTimeout(checkFijos, 0);
    renderVista();
  }

  // ---------- data shape (migrates earlier versions) ----------
  function readAjustes(v) {
    let cs = [];
    if (Array.isArray(v.cuentas)) cs = v.cuentas.filter((c) => c && typeof c.id === "string").map((c) => ({ id: c.id, nombre: String(c.nombre || "Cuenta"), inicial: typeof c.inicial === "number" ? c.inicial : null, moneda: c.moneda === "USD" ? "USD" : "PEN", ...(c.fija === true ? { fija: true } : {}) }));
    else if (typeof v.inicial === "number") cs = [{ id: "general", nombre: "General", inicial: v.inicial, moneda: "PEN" }];
    const ms = Array.isArray(v.metas) ? v.metas.filter((g) => g && typeof g.id === "string" && typeof g.objetivo === "number").map((g) => ({ id: g.id, nombre: String(g.nombre || "Meta"), objetivo: g.objetivo, ahorrado: typeof g.ahorrado === "number" ? g.ahorrado : 0, ...(typeof g.cuenta === "string" ? { cuenta: g.cuenta } : {}) })) : [];
    const ls = {};
    if (v.limites && typeof v.limites === "object") for (const [k, x] of Object.entries(v.limites)) if (typeof x === "number" && x > 0) ls[String(k)] = x;
    const fs = Array.isArray(v.fijos) ? v.fijos.filter((x) => x && typeof x.id === "string" && typeof x.monto === "number").map((x) => ({ id: x.id, nombre: String(x.nombre || "Pago fijo"), monto: x.monto, cur: x.cur === "USD" ? "USD" : x.cur === "PEN" ? "PEN" : null, dia: Math.min(31, Math.max(1, +x.dia || 1)), cuenta: typeof x.cuenta === "string" ? x.cuenta : null, tipo: x.tipo === "in" ? "in" : "out", cat: String(x.cat || ""), last: String(x.last || "") })) : [];
    const pr = typeof v.presupuesto === "number" && v.presupuesto > 0 ? Math.round(v.presupuesto * 100) / 100 : 0;
    const ds = Array.isArray(v.deudas) ? v.deudas.filter((x) => x && typeof x.id === "string" && typeof x.monto === "number" && x.monto > 0).map((x) => ({ id: x.id, tipo: x.tipo === "debo" ? "debo" : "medeben", quien: String(x.quien || "Alguien").slice(0, 60), monto: x.monto, cur: x.cur === "USD" ? "USD" : "PEN", ts: Number(x.ts) || 0, tel: String(x.tel || "").replace(/[^0-9+]/g, "").slice(0, 16), nota: String(x.nota || "").slice(0, 120), pagado: typeof x.pagado === "number" && x.pagado > 0 ? x.pagado : 0, cerrada: Number(x.cerrada) || 0 })) : [];
    return { cuentas: cs, metas: ms, limites: ls, fijos: fs, presupuesto: pr, deudas: ds };
  }
  function readMov(id, v) {
    if (v.kind !== "mov" || typeof v.monto !== "number") return null;
    const tipo = v.tipo === "in" || v.tipo === "tr" ? v.tipo : "out";
    const desc = String(v.desc || "");
    const o = v.orig && typeof v.orig.monto === "number" && typeof v.orig.tc === "number" ? { monto: v.orig.monto, moneda: v.orig.moneda === "USD" ? "USD" : "PEN", tc: v.orig.tc } : null;
    return { id, ts: Number(v.ts) || 0, tipo, monto: v.monto, desc, texto: String(v.texto || ""), orig: o,
      cat: typeof v.cat === "string" ? v.cat : tipo === "tr" ? "Transferencia" : catOf(desc, tipo),
      cuenta: typeof v.cuenta === "string" ? v.cuenta : "general",
      desde: v.desde ? String(v.desde) : undefined, hacia: v.hacia ? String(v.hacia) : undefined,
      montoDest: typeof v.montoDest === "number" ? v.montoDest : null,
      op: typeof v.op === "string" || typeof v.op === "number" ? String(v.op).trim().slice(0, 40) : "",
      foto: typeof v.foto === "string" && v.foto.length < 3e6 ? v.foto : "" };
  }
  const readTc = (v) => (v && typeof v.valor === "number" ? { valor: v.valor, fecha: String(v.fecha || ""), fuente: String(v.fuente || "") } : null);
  const readLibros = (v) => (v && Array.isArray(v.lista) ? v.lista.filter((x) => x && typeof x.id === "string").map((x) => ({ id: x.id, nombre: String(x.nombre || "Recuento") })) : []);
  function adoptOrphans() {
    if (movs.some((m) => m.tipo !== "tr" && m.cuenta === "general") && !acc("general"))
      cuentas = [{ id: "general", nombre: "General", inicial: null, moneda: "PEN" }, ...cuentas];
  }
  function movDoc(m) {
    const d = { kind: "mov", ts: m.ts, tipo: m.tipo, monto: m.monto, desc: m.desc, cat: m.cat, texto: m.texto };
    if (m.orig) d.orig = m.orig;
    if (m.tipo === "tr") { d.desde = m.desde; d.hacia = m.hacia; if (m.montoDest != null) d.montoDest = m.montoDest; } else d.cuenta = m.cuenta;
    if (m.op) d.op = m.op;
    if (m.foto) d.foto = m.foto;
    return d;
  }
  // two movements must never share an id (the id comes from the timestamp)
  const freeTs = (ts) => { const all = new Set(); for (const d of Object.values(data)) for (const m of d.movs || []) all.add(m.id); for (const m of movs) all.add(m.id); while (all.has("m" + ts)) ts++; return ts; };
  function apply(a) { cuentas = a.cuentas; metas = a.metas; limites = a.limites; fijos = a.fijos || []; presupuesto = a.presupuesto > 0 ? a.presupuesto : 0; deudas = a.deudas || []; }
  const emptyBook = () => ({ cuentas: [], metas: [], limites: {}, fijos: [], movs: [], notas: [], presupuesto: 0, deudas: [] });
  function readNota(id, v) {
    if (!v || v.kind !== "nota" || !/^n[\w-]+$/.test(id)) return null;
    const fotos = Array.isArray(v.fotos) ? v.fotos.filter((k) => typeof k === "string" && k.length < 200).slice(0, 10) : [];
    const texto = String(v.texto || "").slice(0, 4000);
    if (!fotos.length && !texto.trim()) return null;
    const o = { id, ts: Number(v.ts) || 0, texto, fotos };
    if (typeof v.cuenta === "string" && v.cuenta) o.cuenta = v.cuenta;
    return o;
  }
  const notaDoc = (n) => { const d = { kind: "nota", ts: n.ts, texto: n.texto, fotos: n.fotos }; if (n.cuenta) d.cuenta = n.cuenta; return d; };
  const ajId = (id) => (id === "principal" ? "ajustes" : "ajustes-" + id);
  const ajDoc = (d) => { const o = { cuentas: d.cuentas, metas: d.metas, limites: d.limites, fijos: d.fijos || [] }; if (d.presupuesto > 0) o.presupuesto = d.presupuesto; if (d.deudas && d.deudas.length) o.deudas = d.deudas; return o; };

  // ---------- storage ----------
  function localStore() {
    const KEY = "caja-v5";
    // CAJA open twice (PWA + a browser tab, or a share that opened a 2nd window): when the other one saves,
    // take its data here too, so this window never writes an old copy over it
    window.addEventListener("storage", (e) => {
      if (e.key !== KEY || !e.newValue) return;
      try {
        const s5 = JSON.parse(e.newValue); if (!s5 || !s5.data) return;
        const readBook = (d) => ({ ...readAjustes(d), movs: (d.movs || []).map((m) => readMov(m.id, { kind: "mov", ...m })).filter(Boolean), notas: (d.notas || []).map((n) => n && readNota(n.id, { ...n, kind: "nota" })).filter(Boolean) });
        const nd = {}; for (const [id, d] of Object.entries(s5.data)) nd[id] = readBook(d);
        const ls = readLibros({ lista: s5.libros }); if (ls.length) libros = ls;
        data = nd; tc = readTc(s5.tc); if (!data[activo]) activo = "principal"; loadActive(); render();
      } catch (er) {}
    });
    try {
      const s5 = JSON.parse(localStorage.getItem(KEY) || "null");
      const readBook = (d) => ({ ...readAjustes(d), movs: (d.movs || []).map((m) => readMov(m.id, { kind: "mov", ...m })).filter(Boolean), notas: (d.notas || []).map((n) => n && readNota(n.id, { ...n, kind: "nota" })).filter(Boolean) });
      if (s5) {
        const ls = readLibros({ lista: s5.libros }); if (ls.length) libros = ls;
        for (const [id, d] of Object.entries(s5.data || {})) data[id] = readBook(d);
        tc = readTc(s5.tc);
      } else {
        const s = JSON.parse(localStorage.getItem("caja-v4") || localStorage.getItem("caja-v3") || localStorage.getItem("caja-chat-v1") || "null");
        if (s) { data.principal = readBook(s.cuentas ? s : { ...(s.cfg || {}), movs: s.movs }); if (!s.cuentas) data.principal.movs = (s.movs || []).map((m) => readMov(m.id, { kind: "mov", ...m })).filter(Boolean); tc = readTc(s.tc); }
      }
    } catch (e) {}
    loadActive();
    const persist = () => {
      syncActive();
      const out = {};
      for (const [id, d] of Object.entries(data)) { out[id] = { ...ajDoc(d), movs: d.movs.map((m) => ({ id: m.id, ...movDoc(m) })) }; if (d.notas && d.notas.length) out[id].notas = d.notas.map((n) => ({ id: n.id, ...notaDoc(n) })); }
      try { localStorage.setItem(KEY, JSON.stringify({ libros, data: out, tc })); } catch (e) {}
    };
    setSync("local", "Solo este equipo");
    return {
      async save(p) { apply({ cuentas, metas, limites, fijos, presupuesto, deudas, ...p }); persist(); render(); },
      async replaceAll(docs) {
        const d = {}; let ls = null;
        const book = (id) => (d[id] = d[id] || emptyBook());
        for (const [id, v] of Object.entries(docs)) {
          if (id === "tc") tc = readTc(v);
          else if (id === "libros") ls = readLibros(v);
          else if (id === "ajustes") Object.assign(book("principal"), readAjustes(v));
          else if (id.startsWith("ajustes-")) Object.assign(book(id.slice(8)), readAjustes(v));
          else { const m = readMov(id, v), lb = typeof v.libro === "string" ? v.libro : "principal"; if (m) book(lb).movs.push(m); else { const n = readNota(id, v); if (n) book(lb).notas.push(n); } }
        }
        if (ls && ls.length) libros = ls;
        data = d; loadActive(); persist(); render();
      },
      async saveTc(t) { tc = t; persist(); render(); },
      async saveLibros(l) { libros = l; persist(); render(); },
      async deleteLibro(id) { delete data[id]; libros = libros.filter((x) => x.id !== id); persist(); render(); },
      async add(m) { m = { ...m, ts: freeTs(m.ts) }; movs.push({ ...m, id: "m" + m.ts }); persist(); render(); return "m" + m.ts; },
      async remove(id) { window.parent.NIDO.movQuitado(id); movs = movs.filter((m) => m.id !== id); persist(); render(); },
      async put(m) { movs = movs.map((x) => (x.id === m.id ? { ...m } : x)); persist(); render(); },
      async addNota(n) { notas.push(n); persist(); render(); },
      async removeNota(id) { notas = notas.filter((n) => n.id !== id); persist(); render(); },
    };
  }
  // ---------- Supabase: your own account (email + password). Each user only reads and writes their own row ----------
  // The publishable key below is public by design: the database only lets a signed-in user touch their own data.
  const SB_URL = "https://cuwrdlynglhyoidmawcb.supabase.co", SB_KEY = "sb_publishable_oi7snQPD1YRKYwihnx2DHw_9RfXulA2", SB_T = "caja_datos", SB_APP = "CAJA", SB_LS = "caja-supa";
  const getSb = () => { try { const s = JSON.parse(localStorage.getItem(SB_LS) || "null"); return s && s.uid && s.refresh ? s : null; } catch (e) { return null; } };
  const setSb = (s) => { try { s ? localStorage.setItem(SB_LS, JSON.stringify(s)) : localStorage.removeItem(SB_LS); } catch (e) {} };
  const sbErr = (status, j, t) => { const e = new Error(String((j && (j.error_description || j.msg || j.message || j.error)) || t || "Supabase " + status)); e.status = status; e.code = (j && (j.error_code || j.code)) || ""; return e; };
  async function sbAuth(path, body) {
    let r; try { r = await fetch(SB_URL + "/auth/v1/" + path, { method: "POST", headers: { apikey: SB_KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) }); } catch (e) { throw sbErr(0, null, "sin conexión"); }
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) throw sbErr(r.status, j, t);
    return j;
  }
  const sbKeep = (j, old) => { const s = { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, uid: (j.user && j.user.id) || (old && old.uid), email: (j.user && j.user.email) || (old && old.email) || "" }; setSb(s); return s; };
  let sbRef = null;
  async function sbToken() {
    const s = getSb(); if (!s) throw sbErr(401, { message: "sesión cerrada" });
    if (s.access && Date.now() < s.exp - 90000) return s.access;
    if (!sbRef) sbRef = sbAuth("token?grant_type=refresh_token", { refresh_token: s.refresh })
      .then((j) => sbKeep(j, s), (e) => { const o = getSb(); if (o && o.refresh !== s.refresh && Date.now() < o.exp - 90000) return o; throw e.status ? Object.assign(e, { status: e.status === 400 ? 401 : e.status }) : e; })
      .finally(() => { sbRef = null; });
    return (await sbRef).access;
  }
  async function sb(method, path, body, extra = {}) {
    const go = (tok) => fetch(SB_URL + path, { method, headers: { apikey: SB_KEY, Authorization: "Bearer " + tok, ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...extra }, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
    const send = async () => { try { return await go(await sbToken()); } catch (e) { if (e.status) throw e; throw sbErr(0, null, "sin conexión"); } };
    let r = await send();
    if (r.status === 401) { const o = getSb(); if (o) { o.exp = 0; setSb(o); } r = await send(); }
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) throw sbErr(r.status, j, t);
    return j;
  }
  // the whole record lives in one row: {app, w, docs} + version (the database only accepts version + 1)
  async function sbLatest() {
    const rows = await sb("GET", `/rest/v1/${SB_T}?select=datos,version&user_id=eq.${getSb().uid}`);
    const row = Array.isArray(rows) && rows[0];
    if (!row) return { docs: {}, v: 0, w: "", none: true };
    return { docs: (row.datos && row.datos.docs) || {}, v: +row.version || 0, w: (row.datos && row.datos.w) || "" };
  }
  async function sbPut(prev, rec) {                 // true: saved · false: another device saved first (read again, retry)
    const uidS = getSb().uid;
    try {
      if (prev.none) { await sb("POST", `/rest/v1/${SB_T}`, { user_id: uidS, datos: rec, version: 1 }, { Prefer: "return=minimal" }); return true; }
      const rows = await sb("PATCH", `/rest/v1/${SB_T}?user_id=eq.${uidS}&version=eq.${prev.v}&select=version`, { datos: rec, version: prev.v + 1 }, { Prefer: "return=representation" });
      return Array.isArray(rows) && rows.length > 0;
    } catch (e) { if (e.status === 409 || e.code === "23505" || e.code === "40001") return false; throw e; }
  }
  function sbWhy(e) {
    const m = String((e && e.message) || ""), st = e && e.status, c = (e && e.code) || "";
    if (!st) return "No hay conexión con Supabase. Revisa tu internet. Si tu proyecto de Supabase quedó en pausa, reactívalo en supabase.com.";
    if (c === "invalid_credentials" || /invalid login/i.test(m)) return "Correo o contraseña incorrectos.";
    if (c === "email_not_confirmed" || /not confirmed/i.test(m)) return "Primero confirma tu correo: abre el mensaje de Supabase y toca el enlace. Luego vuelve y toca Entrar.";
    if (c === "user_already_exists" || /already (been )?registered|already exists/i.test(m)) return "Ese correo ya tiene cuenta: escribe tu contraseña y toca Entrar.";
    if (c === "weak_password" || /password/i.test(m) && /6|short|weak|least/i.test(m)) return "La contraseña debe tener al menos 6 caracteres.";
    if (st === 429 || /rate|too many/i.test(m)) return "Demasiados intentos seguidos. Espera un minuto y vuelve a probar.";
    if (st === 401 || /refresh|jwt|session/i.test(m)) return "Tu sesión venció. Abre Sincronizar y vuelve a entrar con tu correo.";
    if (st === 540 || st === 503 || /paused|inactive/i.test(m)) return "Tu proyecto de Supabase está en pausa. Reactívalo en supabase.com y vuelve a intentar.";
    return "Supabase respondió: " + (m || "error " + st);
  }
  const sbShort = (e) => (!e.status ? "Sin conexión" : e.status === 401 ? "Vuelve a entrar" : "Error de Supabase");
  const rid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
  // ---------- sync outside claude.ai: JSONBin.io (the key stays only on this device) ----------
  const JB = "https://api.jsonbin.io/v3";
  const getJb = () => { try { return JSON.parse(localStorage.getItem("caja-jsonbin") || "null"); } catch (e) { return null; } };
  const setJb = (c) => { try { c ? localStorage.setItem("caja-jsonbin", JSON.stringify(c)) : localStorage.removeItem("caja-jsonbin"); } catch (e) {} };
  const syncReady = () => !window.claude;
  const linkCode = (c) => "CAJA-" + btoa(unescape(encodeURIComponent(JSON.stringify({ k: c.key, b: c.bin, h: c.hdr })))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  function readLink(t) {
    try {
      let s = String(t || "").trim().replace(/^CAJA-/i, "").replace(/-/g, "+").replace(/_/g, "/");
      while (s.length % 4) s += "=";
      const o = JSON.parse(decodeURIComponent(escape(atob(s))));
      return o && o.k && o.b ? { key: o.k, bin: o.b, hdr: o.h || "X-Master-Key" } : null;
    } catch (e) { return null; }
  }
  // PIN-protected link code (CAJA2-…): AES-GCM with a key derived from a 6-digit PIN (PBKDF2, 150k rounds).
  // The code can travel by chat or email; the PIN is typed by hand on the other device. Old CAJA- codes still work.
  const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const ub64u = (s) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
  const canLock = () => !!(window.crypto && crypto.subtle && window.TextEncoder);
  async function pinKey(pin, salt) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(pin)), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function lockedCode(c, pin) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await pinKey(pin, salt), new TextEncoder().encode(JSON.stringify({ k: c.key, b: c.bin, h: c.hdr }))));
    const all = new Uint8Array(28 + ct.length); all.set(salt); all.set(iv, 16); all.set(ct, 28);
    return "CAJA2-" + b64u(all);
  }
  async function openLocked(code, pin) {
    try {
      const all = ub64u(String(code).trim().replace(/^CAJA2-/i, ""));
      const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(16, 28) }, await pinKey(pin, all.slice(0, 16)), all.slice(28));
      const o = JSON.parse(new TextDecoder().decode(pt));
      return o && o.k && o.b ? { key: o.k, bin: o.b, hdr: o.h || "X-Master-Key" } : null;
    } catch (e) { return null; }
  }
  async function jb(method, path, cfg, body, extra = {}) {
    const headers = { [cfg.hdr || "X-Master-Key"]: cfg.key, ...extra };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const r = await fetch(JB + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const t = await r.text();
    let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) { const err = new Error((j && j.message) || ("JSONBin " + r.status)); err.status = r.status; throw err; }
    return j;
  }
  // what JSONBin really said, in plain words (its free plan has a request limit and a size limit per bin)
  function jbWhy(e) {
    const m = String((e && e.message) || ""), st = e && e.status;
    if (/exhaust|limit|quota|upgrade|plan/i.test(m) && !/size/i.test(m)) return "Tu cuenta gratis de JSONBin se quedó sin solicitudes (su plan gratis tiene un límite). La llave está bien: JSONBin la rechaza por eso.";
    if (/size|too large|large/i.test(m)) return "Tus datos pasaron el tamaño máximo que JSONBin permite en el plan gratis.";
    if (st === 401 || /invalid|master key|access key|unauthor/i.test(m)) return "JSONBin dice que esa llave no es válida. Cópiala de nuevo desde jsonbin.io → API Keys (X-Master-Key).";
    if (st === 403) return "JSONBin no dio permiso" + (m ? ` (“${m}”)` : "") + ".";
    if (st === 404) return "Ese espacio de datos ya no existe en JSONBin.";
    if (!st) return "No hay conexión con JSONBin. Revisa tu internet.";
    return "JSONBin respondió: " + (m || "error " + st);
  }
  // a tiny document store with the same shape CAJA already uses (collection.onSnapshot, doc.set, doc.delete)
  const syncInfo = { last: 0, pend: 0, now: null };
  // three-way merge for the settings docs: apply only what THIS device changed (vs. what it last saw)
  // on top of the newest server copy, so a device with old data never erases another device's changes
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function mergeList(base = [], mine = [], theirs = []) {
    const B = new Map(base.map((x) => [x.id, x])), M = new Map(mine.map((x) => [x.id, x]));
    const out = theirs.filter((x) => !(B.has(x.id) && !M.has(x.id)))          // I deleted it
      .map((x) => (M.has(x.id) && !same(M.get(x.id), B.get(x.id)) ? M.get(x.id) : x)); // I changed it
    for (const x of mine) if (!B.has(x.id) && !out.some((y) => y.id === x.id)) out.push(x); // I added it
    return out;
  }
  function mergeObj(base = {}, mine = {}, theirs = {}) {
    const out = { ...theirs };
    for (const k of new Set([...Object.keys(base), ...Object.keys(mine)])) if (!same(base[k], mine[k])) { if (mine[k] === undefined) delete out[k]; else out[k] = mine[k]; }
    return out;
  }
  function merge3(base, mine, theirs) {
    if (!base || !theirs || typeof mine !== "object") return mine;
    const out = { ...theirs };
    for (const k of new Set([...Object.keys(base), ...Object.keys(mine)])) {
      if (same(base[k], mine[k])) continue;
      if (Array.isArray(mine[k]) && Array.isArray(theirs[k])) out[k] = mergeList(base[k] || [], mine[k], theirs[k]);
      else if (k === "limites" && mine[k] && theirs[k]) out[k] = mergeObj(base[k] || {}, mine[k], theirs[k]);
      else out[k] = mine[k];
    }
    return out;
  }
  function remoteDb(cfg) {
    let docs = {}, version = 0, wtag = "", subs = [], pending = [], flushing = false;
    try { const c = JSON.parse(localStorage.getItem("caja-sync-cache") || "null"); if (c && c.bin === cfg.bin) { docs = c.docs || {}; version = c.version || 0; wtag = c.w || ""; pending = Array.isArray(c.pending) ? c.pending.filter((o) => o && typeof o.id === "string") : []; } } catch (e) {}
    const cache = () => { try { localStorage.setItem("caja-sync-cache", JSON.stringify({ bin: cfg.bin, docs, version, w: wtag, pending })); syncInfo.pend = pending.length; } catch (e) {} };
    // another CAJA window saved: keep its unsent changes too (sending the same change twice is harmless)
    window.addEventListener("storage", (e) => {
      if (e.key !== "caja-sync-cache" || !e.newValue) return;
      try {
        const c = JSON.parse(e.newValue); if (!c || c.bin !== cfg.bin) return;
        let changed = false;
        if ((c.version || 0) > version) {
          docs = c.docs || {}; version = c.version || 0; wtag = c.w || ""; changed = true;
          // changes the other window already sent are done: drop them here so an old value is never sent again
          if (!flushing) pending = pending.filter((o) => (o.del ? Object.prototype.hasOwnProperty.call(docs, o.id) : JSON.stringify(docs[o.id]) !== JSON.stringify(o.v)));
        }
        const mine = new Set(pending.map((o) => o.id));   // never put an older change from the other window after a newer one here
        for (const o of Array.isArray(c.pending) ? c.pending : []) if (o && typeof o.id === "string" && !mine.has(o.id)) { pending.push(o); mine.add(o.id); changed = true; }
        if (changed) { syncInfo.pend = pending.length; emit(); if (pending.length) flush(); }
      } catch (er) {}
    });
    const view = () => { const d = { ...docs }; for (const o of pending) { if (o.del) delete d[o.id]; else d[o.id] = o.v; } return d; };
    // v53: only repaint when the data really changed (a sync that brings nothing new no longer makes the screen flash)
    let lastSig = null;
    const emit = () => { const d = view(); const sig = JSON.stringify(d) + (pending.length > 0 ? "|p" : ""); if (sig === lastSig) return; lastSig = sig; const snap = { docs: Object.entries(d).map(([id, v]) => ({ id, data: () => v })), metadata: { hasPendingWrites: pending.length > 0 } }; subs.forEach((f) => f(snap)); };
    const why = (e) => (cfg.sb ? sbWhy(e) : jbWhy(e));
    const latest = cfg.sb ? sbLatest : async () => { const rec = await jb("GET", `/b/${cfg.bin}/latest`, cfg, undefined, { "X-Bin-Meta": "false" }); return { docs: (rec && rec.docs) || {}, v: (rec && rec.v) || 0, w: (rec && rec.w) || "" }; };
    async function pull() {
      try {
        const s = await latest();
        if (s.w !== wtag || s.v !== version) { docs = s.docs; version = s.v; wtag = s.w; cache(); emit(); } else if (!subs.length || !Object.keys(docs).length) emit();
        setSync("on", "Sincronizado"); syncInfo.last = Date.now();
      } catch (e) { const w = why(e); setSync("err", cfg.sb ? sbShort(e) : /solicitudes/.test(w) ? "JSONBin: sin solicitudes" : e.status === 401 || e.status === 403 ? "Llave sin permiso" : "Sin conexión"); syncInfo.err = w; emit(); }
    }
    async function flush() {
      if (flushing) return; flushing = true;
      try {
        while (pending.length) {
          const ops = pending.slice();
          const s = await latest();                       // read first, so changes from other devices are kept
          const next = { ...s.docs };
          for (const o of ops) { if (o.del) delete next[o.id]; else next[o.id] = /^(ajustes|libros)/.test(o.id) && o.base ? merge3(o.base, o.v, next[o.id]) : o.v; }
          const w = rid();
          if (cfg.sb) {
            // the database refuses a save based on an old copy: then read again and apply our changes on top
            if (!(await sbPut(s, { app: SB_APP, w, docs: next }))) { const c = await latest(); docs = c.docs; version = c.v; wtag = c.w; continue; }
          } else {
            await jb("PUT", `/b/${cfg.bin}`, cfg, { app: "CAJA", v: s.v + 1, w, docs: next });
            // check our write is the one that stayed; if another device wrote over it, apply our changes again on top
            await new Promise((ok) => setTimeout(ok, 350 + Math.random() * 400));
            const chk = await latest();
            if (chk.w !== w) { docs = chk.docs; version = chk.v; wtag = chk.w; continue; }
          }
          docs = next; version = s.v + 1; wtag = w; pending.splice(0, ops.length); cache(); emit(); setSync("on", "Sincronizado"); syncInfo.last = Date.now();
        }
      } catch (e) { const w = why(e); syncInfo.err = w; setSync("err", cfg.sb ? (e.status === 401 ? "Vuelve a entrar · guardado en este equipo" : "Sin conexión · reintentando") : /solicitudes/.test(w) ? "JSONBin: sin solicitudes · guardado en este equipo" : "Sin conexión · reintentando"); setTimeout(flush, /solicitudes/.test(w) ? 600000 : cfg.sb && e.status === 401 ? 120000 : 30000); }
      finally { flushing = false; }
    }
    // several changes in a row (a voucher + its photo, an edit) go up together: fewer requests to JSONBin
    let flushT = 0;
    const queue = (op) => { pending.push(op); cache(); emit(); setSync("on", navigator.onLine === false ? "Sin internet · se guardará al volver" : "Guardando…"); clearTimeout(flushT); flushT = setTimeout(flush, 1200); return Promise.resolve(); };
    syncInfo.now = () => (pending.length ? flush() : pull());
    syncInfo.ids = () => new Set(pending.map((o) => o.id));
    window.addEventListener("online", () => { if (pending.length) flush(); else pull(); });
    // look for the other device's changes when CAJA comes back to the front (at most once a minute) and every 5 min while open
    setInterval(() => { if (document.visibilityState === "visible" && !pending.length) pull(); }, 300000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && !pending.length && Date.now() - (syncInfo.last || 0) > 60000) pull(); });
    return {
      collection: () => ({
        onSnapshot(fn) { subs.push(fn); setTimeout(() => { if (Object.keys(docs).length || pending.length) emit(); if (pending.length) flush(); else pull(); }, 0); return () => {}; },
        doc: (id) => ({ set: (v) => { const cur = view()[id]; return queue({ id, v: JSON.parse(JSON.stringify(v)), base: cur ? JSON.parse(JSON.stringify(cur)) : null }); }, delete: () => queue({ id, del: true }) }),
      }),
    };
  }
  // current local data as the documents the synced store keeps
  function localDocs() {
    syncActive();
    const out = { libros: { lista: libros } };
    if (tc) out.tc = tc;
    for (const l of libros) {
      const d = data[l.id]; if (!d) continue;
      out[ajId(l.id)] = ajDoc(d);
      for (const m of d.movs) { const doc = movDoc(m); if (l.id !== "principal") doc.libro = l.id; out[m.id] = doc; }
      for (const n of d.notas || []) { const doc = notaDoc(n); if (l.id !== "principal") doc.libro = l.id; out[n.id] = doc; }
    }
    return out;
  }
  async function createBin(key) {
    let last = null;
    for (const hdr of ["X-Master-Key", "X-Access-Key"]) {
      try {
        const r = await jb("POST", "/b", { key, hdr }, { app: "CAJA", v: 1, docs: localDocs() }, { "X-Bin-Name": "CAJA", "X-Bin-Private": "true" });
        return { key, hdr, bin: r.metadata.id };
      } catch (e) { last = e; if (e.status !== 401 && e.status !== 403) break; }
    }
    throw last;
  }
  // Supabase screen: sign in once per device with the same email and password; the data follows the account
  function sbSheet(b, jcfg) {
    const ses = getSb();
    if (ses) {
      b.innerHTML = `<p class="sheet-note" style="font-size:14px;color:var(--ink);margin-top:0">Tus cuentas se guardan en la nube con la cuenta <b>${esc(ses.email || "")}</b>. Solo tú puedes verlas.</p>${$("sync").classList.contains("err") && syncInfo.err ? `<p class="sheet-note" style="color:var(--red)"><b>No se está sincronizando.</b> ${esc(syncInfo.err)} Lo que registres queda guardado en este equipo y se sube cuando vuelva la conexión.</p>` : ""}
        <p class="sheet-note fc-stat" id="fcStat"></p>
        <p class="sheet-note" style="font-size:14px;color:var(--ink)"><b>En tu otro equipo:</b> abre CAJA → Menú → Sincronizar y entra con el mismo correo y contraseña. Verás lo mismo en los dos.</p>
        <div class="opts row"><button class="opt primary" type="button" id="sbNow">Sincronizar ahora</button><button class="opt" type="button" id="sbOut">Cerrar sesión</button></div>
        <p class="sheet-note" id="codeMsg"></p>`;
      paintFc();
      $("sbNow").onclick = async () => { $("sbNow").textContent = "Sincronizando…"; try { if (syncInfo.now) await syncInfo.now(); } catch (e) {} $("sbNow").textContent = "Sincronizar ahora"; $("codeMsg").textContent = $("sync").classList.contains("err") ? syncInfo.err || "" : "Listo ✓"; };
      // closing the session keeps everything you see on this device (also changes not uploaded yet)
      $("sbOut").onclick = async () => {
        if (!confirm("¿Cerrar sesión en este equipo? Tus datos quedan guardados aquí y en Supabase.")) return;
        if (!keepHere("caja-v5-antes-desconectar")) return;
        await pushOff();
        sbAuth("logout", {}).catch(() => {});
        setSb(null); try { localStorage.removeItem("caja-sync-cache"); } catch (e) {} location.reload();
      };
      return;
    }
    b.innerHTML = `<p class="sheet-note" style="font-size:14px;color:var(--ink);margin-top:0">Guarda tus cuentas en la nube y tenlas iguales en el celular y la laptop. Entra con tu correo y una contraseña; en cada equipo se hace una sola vez.</p>
      ${jcfg ? `<p class="sheet-note" style="font-size:14px;color:var(--ink)">Ahora usas JSONBin. Al entrar, <b>todo lo de este equipo pasa a Supabase</b> (se junta con lo que ya tengas ahí; no se borra nada).</p>` : ""}
      <div class="sb-form"><input class="ed-in" id="sbMail" type="email" inputmode="email" autocomplete="username" placeholder="tu@correo.com" aria-label="Correo">
      <input class="ed-in" id="sbPass" type="password" autocomplete="current-password" placeholder="Contraseña (mínimo 6)" aria-label="Contraseña">
      <div class="opts row"><button class="opt primary" type="button" id="sbIn">Entrar</button><button class="opt" type="button" id="sbUp">Crear cuenta</button></div><button type="button" class="linkish" id="sbOlv" style="min-height:44px">Olvidé mi contraseña</button></div>
      <p class="sheet-note" id="codeMsg" aria-live="polite"></p>
      <p class="sheet-note">Es la misma cuenta de FOCO, CrediCero y Modo Bestia: usa el mismo correo y contraseña. Tu contraseña no se guarda en este equipo.</p>
      <p class="sheet-note"><button type="button" class="linkish" id="jbView">${jcfg ? "Ver mi conexión JSONBin" : "Usar JSONBin (antiguo)"}</button></p>`;
    $("jbView").onclick = () => { window.__jbView = true; syncSheet(); };
    const go = async (mode) => {
      const email = $("sbMail").value.trim(), pass = $("sbPass").value, msg = $("codeMsg"), btn = $(mode === "up" ? "sbUp" : "sbIn"), lbl = btn.textContent;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = "Escribe tu correo completo."; return; }
      if (pass.length < 6) { msg.textContent = "La contraseña debe tener al menos 6 caracteres."; return; }
      btn.disabled = true; btn.textContent = mode === "up" ? "Creando…" : "Entrando…";
      try {
        const j = mode === "up" ? await sbAuth("signup", { email, password: pass }) : await sbAuth("token?grant_type=password", { email, password: pass });
        if (!j || !j.access_token) { msg.innerHTML = `Te mandé un correo a <b>${esc(email)}</b> para confirmar la cuenta. Ábrelo, toca el enlace y luego vuelve aquí y toca <b>Entrar</b>.`; return; }
        btn.textContent = "Subiendo tus datos…";
        await sbJoin(j, (t) => { msg.textContent = t; });
        location.reload();
      } catch (e) { msg.textContent = sbWhy(e); }
      finally { if (document.body.contains(btn)) { btn.disabled = false; if (/…$/.test(btn.textContent)) btn.textContent = lbl; } }
    };
    $("sbIn").onclick = () => go("in"); $("sbUp").onclick = () => go("up");
    $("sbPass").addEventListener("keydown", (e) => { if (e.key === "Enter") go("in"); });
    $("sbOlv").onclick = async () => {
      const email = $("sbMail").value.trim(), msg = $("codeMsg"), b = $("sbOlv");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = "Escribe arriba tu correo y vuelve a tocar «Olvidé mi contraseña»."; $("sbMail").focus(); return; }
      b.disabled = true; msg.textContent = "Enviando…";
      try { await sbAuth("recover?redirect_to=" + encodeURIComponent("https://josearg0311-sudo.github.io/PAPOTAS/consejero/"), { email }); msg.innerHTML = `Si <b>${esc(email)}</b> tiene cuenta, te llegará un correo. Abre el enlace: se abre CrediCero y ahí eliges tu contraseña nueva. Sirve para CAJA, FOCO, CrediCero y Modo Bestia. Revisa también spam.`; }
      catch (e) { msg.textContent = e.status === 429 ? "Ya pediste varios correos. Espera una hora y vuelve a intentarlo." : sbWhy(e); }
      finally { b.disabled = false; }
    };
  }
  // a full copy of what this device shows, in the local format (used before leaving a synced mode)
  function keepHere(backupKey) {
    try {
      syncActive();
      const out = {};
      for (const [id, d] of Object.entries(data)) { out[id] = { ...ajDoc(d), movs: d.movs.map((m) => ({ id: m.id, ...movDoc(m) })) }; if (d.notas && d.notas.length) out[id].notas = d.notas.map((n) => ({ id: n.id, ...notaDoc(n) })); }
      const old = localStorage.getItem("caja-v5"); if (old) localStorage.setItem(backupKey, old);
      localStorage.setItem("caja-v5", JSON.stringify({ libros, data: out, tc }));
      return true;
    } catch (e) { toast("No pude guardar una copia en este equipo. No cambié nada."); return false; }
  }
  // first sign-in on a device: what this device has joins what the account already has (nothing is dropped)
  async function sbJoin(j, say) {
    // photos that are only in JSONBin: bring them to this device first, so they go up to Supabase afterwards
    if (getJb() && fotoIdx) {
      say("Trayendo tus fotos de JSONBin…");
      for (const k of fotoKeysInUse()) if (fotoBins[k] && !/^sb:/.test(fotoBins[k]) && !(await fotoGetRaw(k).catch(() => null))) await Promise.race([fcFetch(k), new Promise((ok) => setTimeout(ok, 8000))]);
    }
    if (!keepHere("caja-v5-antes-supabase")) throw new Error("No pude guardar una copia local antes de conectar.");
    const mine = localDocs(), hasMine = Object.values(mine).some((v) => v && (v.kind === "mov" || v.kind === "nota" || (Array.isArray(v.movs) && v.movs.length)) ) || Object.keys(mine).some((id) => /^m\d/.test(id));
    const prevSes = getSb();
    sbKeep(j);
    try {
      say("Subiendo tus datos…");
      for (let i = 0; i < 5; i++) {
        const s = await sbLatest();
        if (!s.none && !hasMine) return;                     // nothing here yet: just use what the account has
        const next = { ...s.docs };
        for (const [id, v] of Object.entries(mine)) {
          if (!(id in next)) next[id] = v;
          else if (/^(ajustes|libros)/.test(id) && v && typeof v === "object") {
            const o = { ...next[id] };
            for (const [k, x] of Object.entries(v)) { if (o[k] === undefined) o[k] = x; else if (Array.isArray(x) && Array.isArray(o[k])) o[k] = [...o[k], ...x.filter((y) => !(y && y.id && o[k].some((z) => z && z.id === y.id)))]; }
            next[id] = o;
          }
        }
        if (await sbPut(s, { app: SB_APP, w: rid(), docs: next })) {
          const old = localStorage.getItem("caja-jsonbin"); if (old) { localStorage.setItem("caja-jsonbin-antes", old); setJb(null); }
          try { localStorage.removeItem("caja-sync-cache"); } catch (e) {}
          return;
        }
      }
      throw new Error("Otro equipo estaba guardando al mismo tiempo. Vuelve a tocar Entrar.");
    } catch (e) { setSb(prevSes); throw e; }
  }
  function syncSheet() {
    clearTimeout(sheetT); $("plus").classList.remove("on");
    const cfg = getJb();
    $("sheet").dataset.kind = ""; $("sheetTitle").textContent = "Sincronizar con JSONBin";
    const b = $("sheetBody");
    if (!window.claude && (getSb() || !window.__jbView)) { $("sheetTitle").textContent = "Sincronizar equipos"; sbSheet(b, cfg); }
    else if (window.claude) {
      b.innerHTML = `<p class="sheet-note" style="font-size:14px;color:var(--ink);margin-top:0">Esta versión de CAJA está en claude.ai y ya se sincroniza sola con tu cuenta de Claude: abre este mismo link en tu celular y tu laptop.</p>
        <p class="sheet-note" style="font-size:14px;color:var(--ink)">claude.ai no deja que sus páginas se conecten a otros sitios, así que <b>JSONBin funciona en la versión independiente de CAJA</b>, la que abres en JS Bin o en tu navegador.</p>
        <div class="opts"><button class="opt primary" type="button" id="getJsbin">Descargar CAJA con JSONBin</button></div>
        <ol class="steps"><li>Abre el archivo en tu navegador, o pégalo en el panel HTML de jsbin.com.</li><li>Toca “Solo este equipo” arriba.</li><li>Pega tu X-Master-Key de jsonbin.io y toca Conectar.</li><li>En tus otros dispositivos, pega el código de enlace que te muestra.</li></ol>
        <p class="sheet-note" id="getMsg"></p>`;
      $("getJsbin").onclick = async () => {
        $("getJsbin").textContent = "Preparando…";
        try {
          const blob = await (await fetch("caja-jsbin.html")).blob();
          const dl = await window.claude.use("downloads");
          if (!dl) throw { code: "unavailable" };
          await dl.save({ filename: "caja-jsonbin.html", data: blob });
          $("getJsbin").textContent = "Descargar CAJA con JSONBin";
        } catch (e) {
          $("getJsbin").textContent = "Descargar CAJA con JSONBin";
          if (e && e.code === "declined") return;
          $("getMsg").textContent = e && e.code === "host_unavailable" ? "Esta app no puede guardar archivos. Ábrela en el navegador o en una computadora." : "No se pudo descargar ahora. Inténtalo otra vez.";
        }
      };
    } else if (cfg) {
      b.innerHTML = `<p class="sheet-note" style="font-size:14px;color:var(--ink);margin-top:0">Este dispositivo guarda tus cuentas en tu JSONBin (bin <b>${esc(cfg.bin)}</b>).</p>${$("sync").classList.contains("err") && syncInfo.err ? `<p class="sheet-note" style="color:var(--red)"><b>No se está sincronizando.</b> ${esc(syncInfo.err)} Lo que registres queda guardado en este equipo y se sube cuando JSONBin vuelva a responder.</p>` : ""}
        <p class="sheet-note fc-stat" id="fcStat"></p>
        <p class="sheet-note">Para conectar otro dispositivo, abre CAJA allí, toca “Sincronizar”, pega este código y escribe el PIN.</p>
        <div class="code-box small" id="codeBox">${canLock() ? "Generando código protegido…" : esc(linkCode(cfg))}</div>
        <div class="pin-box" id="pinWrap" ${canLock() ? "" : "hidden"}><span>PIN</span><b id="pinBox">······</b><small>Escríbelo a mano en el otro dispositivo. No lo envíes junto con el código.</small></div>
        <div class="opts row"><button class="opt primary" type="button" id="shareLink">Enviar enlace al otro equipo</button><button class="opt" type="button" id="copyCode">Copiar código</button><button class="opt" type="button" id="unlink">Desconectar</button></div>
        <p class="sheet-note">El enlace lleva el código cifrado: ábrelo en la laptop (o el otro celular) y escribe el PIN de arriba. Sin el PIN no sirve.</p>
        <p class="sheet-note">El código va cifrado con el PIN: sin el PIN no sirve. ${canLock() ? `<button type="button" class="linkish" id="classicCode">Usar código clásico</button> (solo para versiones antiguas de CAJA; no lleva PIN).` : ""}</p>`;
      paintFc();
      let shown = linkCode(cfg);
      if (canLock()) {
        const pin = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
        lockedCode(cfg, pin).then((c) => { shown = c; if ($("codeBox")) { $("codeBox").textContent = c; $("pinBox").textContent = pin; } }).catch(() => { if ($("codeBox")) { $("codeBox").textContent = linkCode(cfg); $("pinWrap").hidden = true; } });
        $("classicCode").onclick = () => { shown = linkCode(cfg); $("codeBox").textContent = shown; $("pinWrap").hidden = true; };
      }
      // one link: the other device opens it and only types the PIN (the code travels after "#", it never reaches Netlify)
      $("shareLink").onclick = async () => {
        const url = location.origin + location.pathname + "#enlace=" + encodeURIComponent(shown);
        window.__cajaExt = Date.now();
        try { if (navigator.share) { await navigator.share({ title: "Conectar CAJA", text: "Abre este enlace en tu otro equipo para conectar CAJA (te pedirá el PIN):", url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
        try { await navigator.clipboard.writeText(url); $("shareLink").textContent = "Enlace copiado ✓"; } catch (e) { $("codeBox").textContent = url; }
      };
      $("copyCode").onclick = async () => { try { await navigator.clipboard.writeText(shown); $("copyCode").textContent = "Copiado"; } catch (e) { const r = document.createRange(); r.selectNodeContents($("codeBox")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); $("copyCode").textContent = "Selecciónalo y cópialo"; } };
      // disconnecting keeps everything you see on this device (also changes JSONBin had not received yet)
      $("unlink").onclick = () => {
        try {
          syncActive();
          const out = {};
          for (const [id, d] of Object.entries(data)) { out[id] = { ...ajDoc(d), movs: d.movs.map((m) => ({ id: m.id, ...movDoc(m) })) }; if (d.notas && d.notas.length) out[id].notas = d.notas.map((n) => ({ id: n.id, ...notaDoc(n) })); }
          const old = localStorage.getItem("caja-v5"); if (old) localStorage.setItem("caja-v5-antes-desconectar", old);
          localStorage.setItem("caja-v5", JSON.stringify({ libros, data: out, tc }));
        } catch (e) { toast("No pude guardar una copia en este equipo. No desconecté nada."); return; }
        setJb(null); try { localStorage.removeItem("caja-sync-cache"); } catch (e) {} location.reload();
      };
    } else {
      b.innerHTML = `<p class="sheet-note" style="font-size:14px;color:var(--ink);margin-top:0">Guarda tus datos en la nube gratis y tenlos iguales en el celular y la laptop. Así no se pierden aunque se borre el navegador. Se hace una sola vez:</p>
        <ol class="steps"><li>Entra a <b>jsonbin.io</b> y crea tu cuenta gratis (puedes entrar con Google).</li><li>Arriba, abre <b>API Keys</b> y copia la <b>X-Master-Key</b> (empieza con <b>$2a$10$</b>).</li><li>Pégala aquí abajo y toca <b>Conectar</b>. Tus datos de ahora se suben solos.</li><li>En la laptop: abre CAJA → Sincronizar → pega el <b>código</b> y el <b>PIN</b> que te mostrará este celular.</li></ol>
        <p class="sheet-note" style="font-size:14px;color:var(--ink)"><b>¿Ya usas CAJA sincronizada en otro equipo?</b> Ahí abre Menú → Sincronizar equipos y copia aquí su <b>código</b> y su <b>PIN</b>. Así ves los mismos datos.</p>
        <div class="code-in"><input id="codeIn" placeholder="CAJA2-…" autocomplete="off" aria-label="Código de enlace"><input id="pinIn" class="pin-in" inputmode="numeric" maxlength="6" placeholder="PIN" autocomplete="off" aria-label="PIN del código"><button class="opt primary" type="button" id="useCode">Conectar</button></div>
        <p class="sheet-note" style="margin-top:16px"><b>¿Es la primera vez?</b> Pega tu X-Master-Key. CAJA crea un espacio nuevo con los datos de <b>este</b> equipo (si ya lo usas en otro equipo, mejor usa el código de arriba).</p>
        <div class="code-in"><input id="keyIn" type="password" placeholder="$2a$10$…" autocomplete="off" aria-label="X-Master-Key de JSONBin"><button class="opt primary" type="button" id="mkBin">Conectar</button></div>
        <p class="sheet-note" id="codeMsg"></p>
        <p class="sheet-note">Tu llave se guarda solo en este navegador. No se sube a ningún otro lado.</p>`;
      $("mkBin").onclick = async () => {
        // copied keys often bring spaces, line breaks, quotes or invisible characters: keep only what a key can have
        const key = $("keyIn").value.replace(/[\s\u200b-\u200d\ufeff"'“”‘’`]/g, "");
        if (key.length < 20) { $("codeMsg").textContent = "Esa llave está incompleta. Cópiala completa desde jsonbin.io."; return; }
        if (!/^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/.test(key)) { $("codeMsg").textContent = `Esa no parece la X-Master-Key: debe empezar con $2a$10$ y tener 60 caracteres (la tuya tiene ${key.length}). En jsonbin.io → API Keys toca el ícono de copiar junto a "X-Master-Key".`; return; }
        $("mkBin").textContent = "Creando…";
        try { const c = await createBin(key); setJb(c); try { localStorage.removeItem("caja-sync-cache"); } catch (e) {} location.reload(); }
        catch (e) { $("mkBin").textContent = "Conectar"; $("codeMsg").textContent = jbWhy(e); }
      };
      $("useCode").onclick = async () => {
        const raw = $("codeIn").value.trim();
        let c = null;
        if (/^CAJA2-/i.test(raw)) {
          if (!canLock()) { $("codeMsg").textContent = "Este navegador no puede abrir códigos protegidos. Pide un código clásico en el otro dispositivo."; return; }
          const pin = $("pinIn").value.trim();
          if (!/^\d{6}$/.test(pin)) { $("codeMsg").textContent = "Escribe el PIN de 6 dígitos que muestra el otro dispositivo."; return; }
          $("useCode").textContent = "Verificando…";
          c = await openLocked(raw, pin);
          if (!c) { $("useCode").textContent = "Conectar"; $("codeMsg").textContent = "El PIN no coincide con ese código. Revisa los 6 dígitos."; return; }
        } else c = readLink(raw);
        if (!c) { $("codeMsg").textContent = "Ese código no es válido. Cópialo completo desde el otro dispositivo."; return; }
        $("useCode").textContent = "Conectando…";
        try { await jb("GET", `/b/${c.bin}/latest`, c, undefined, { "X-Bin-Meta": "false" }); setJb(c); try { localStorage.removeItem("caja-sync-cache"); } catch (e) {} location.reload(); }
        catch (e) { $("useCode").textContent = "Conectar"; $("codeMsg").textContent = "No pude abrir tus datos con ese código. " + jbWhy(e); }
      };
    }
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
  }

  async function connect() {
    let db = null, user = null;
    try { if (window.claude && window.claude.use) [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]); } catch (e) {}
    if (user) { try { const me = await user.me(); userName = String((me && me.name) || "").trim().split(/\s+/)[0] || ""; greeting(); } catch (e) {} }
    let uid = db && user ? await user.id().catch(() => null) : null;
    const sbs = syncReady() ? getSb() : null;
    if (!db && sbs) { db = remoteDb({ bin: "sb:" + sbs.uid, sb: true }); uid = "sync"; }
    else if (!db && syncReady() && getJb()) { db = remoteDb(getJb()); uid = "sync"; }
    if (!db || !uid) { store = localStore(); if (!window.claude) setSync("local", "Solo este equipo"); render(); return; }
    const col = db.collection("data/users/" + uid);
    if (uid === "sync") fotoIdx = { set: (id, v) => col.doc(id).set(v), del: (id) => col.doc(id).delete() };
    const timer = setTimeout(() => setSync("err", "Sin conexión"), 10000);
    col.onSnapshot((snap) => {
      clearTimeout(timer);
      const d = {}, bins = {}; let ls = null, t = null;
      const book = (id) => (d[id] = d[id] || emptyBook());
      for (const doc of snap.docs) {
        const v = doc.data() || {};
        if (doc.id === "tc") t = readTc(v);
        else if (doc.id === "libros") ls = readLibros(v);
        else if (doc.id === "ajustes") Object.assign(book("principal"), readAjustes(v));
        else if (doc.id.startsWith("ajustes-")) Object.assign(book(doc.id.slice(8)), readAjustes(v));
        else if (/^x[\w-]+$/.test(doc.id) && v.kind === "fotobin") { if (typeof v.k === "string" && typeof v.bin === "string") bins[v.k] = v.bin; }
        else { const m = readMov(doc.id, v), lb = typeof v.libro === "string" ? v.libro : "principal"; if (m) book(lb).movs.push(m); else { const n = readNota(doc.id, v); if (n) book(lb).notas.push(n); } }
      }
      if (ls && ls.length) libros = ls;
      data = d; tc = t; loadActive();
      if (uid === "sync") { fotoBins = bins; for (const k of fotoMiss) if (bins[k]) fcFetch(k).then((got) => { if (got) { fotoMiss.delete(k); render(); } }); if (!fcScanned) { fcScanned = true; setTimeout(() => fcScan().catch(() => {}), 2500); } }   // the index includes this device's unsent writes
      setSync("on", "Sincronizado"); syncInfo.last = Date.now();
      render();
    }, (e) => { clearTimeout(timer); setSync("err", "Sin conexión (" + ((e && e.code) || "error") + ")"); });
    store = {
      async save(p) { apply({ cuentas, metas, limites, fijos, presupuesto, deudas, ...p }); render(); await col.doc(ajId(activo)).set(ajDoc({ cuentas, metas, limites, fijos, presupuesto, deudas })); },
      async replaceAll(docs) {
        const now = localDocs();
        for (const id of Object.keys(now)) if (!(id in docs)) await col.doc(id).delete();
        for (const [id, v] of Object.entries(docs)) if (/^(tc|libros|ajustes(-[\w-]+)?|m[\w-]+|n[\w-]+)$/.test(id) && v && typeof v === "object") await col.doc(id).set(v);
      },
      async saveTc(t) { tc = t; render(); await col.doc("tc").set(t); },
      async saveLibros(l) { libros = l; render(); await col.doc("libros").set({ lista: l }); },
      async deleteLibro(id) {
        for (const m of (data[id] || emptyBook()).movs) await col.doc(m.id).delete();
        for (const n of (data[id] || emptyBook()).notas || []) await col.doc(n.id).delete();
        await col.doc(ajId(id)).delete().catch(() => {});
        libros = libros.filter((x) => x.id !== id);
        await col.doc("libros").set({ lista: libros });
      },
      async add(m) { m = { ...m, ts: freeTs(m.ts) }; const doc = movDoc(m); if (activo !== "principal") doc.libro = activo; await col.doc("m" + m.ts).set(doc); return "m" + m.ts; },
      async remove(id) { window.parent.NIDO.movQuitado(id); await col.doc(id).delete(); },
      async put(m) { const doc = movDoc(m); if (activo !== "principal") doc.libro = activo; await col.doc(m.id).set(doc); },
      async addNota(n) { const doc = notaDoc(n); if (activo !== "principal") doc.libro = activo; await col.doc(n.id).set(doc); },
      async removeNota(id) { await col.doc(id).delete(); },
    };
  }

  // ---------- wire up ----------
  const clearTmp = () => { pendingText = null; ephemeral = ephemeral.filter((e) => !e.tmp); };
  $("eye").innerHTML = svgI("eye"); $("plus").innerHTML = svgI("menu", 2); $("mic").innerHTML = svgI("mic");
  $("searchBtn").innerHTML = svgI("buscar", 2); $("clip").innerHTML = svgI("clip", 2); $("sheetX").innerHTML = svgI("x", 2);
  $("sheetX").addEventListener("click", () => closeSheet());
  document.querySelector(".send").innerHTML = svgI("send", 2.4);
  $("collapse").innerHTML = svgI("up", 2); $("bookPill").insertAdjacentHTML("beforeend", svgI("down", 2.2));
  let privacy = false;
  collapsed = false; try { privacy = localStorage.getItem("caja-priv") === "1"; collapsed = localStorage.getItem("caja-col3") === "1"; } catch (e) {}
  function applyPrefs() {
    $("app").classList.toggle("privacy", privacy);
    $("eye").innerHTML = svgI(privacy ? "eyeoff" : "eye"); $("eye").classList.toggle("on", privacy);
    $("eye").setAttribute("aria-pressed", String(privacy)); $("eye").setAttribute("aria-label", privacy ? "Mostrar saldos" : "Ocultar saldos");
    $("summary").classList.toggle("collapsed", vista === "chat" && (collapsed || !!flow || !cuentas.length));
  }
  $("cam").innerHTML = svgI("camera", 2);
  $("cam").addEventListener("click", () => { const i = $("cFile"); i.value = ""; i.click(); });
  $("clip").addEventListener("click", () => pickPhotos());
  $("pFile").addEventListener("change", async () => { const fs = [...$("pFile").files]; $("pFile").value = ""; if (!fs.length) return; if (await tryBackup(fs)) return; composeSheet(fs); });
  $("cFile").addEventListener("change", () => { const fs = [...$("cFile").files]; $("cFile").value = ""; if (fs.length) composeSheet(fs); });
  $("vFile").addEventListener("change", () => { const fs = [...$("vFile").files]; $("vFile").value = ""; $("vFile").multiple = true; if (fs.length) queueVouchers(fs, "file"); else vAttach = null; });
  // laptop: Ctrl+V a screenshot of the voucher, or drop the image on the window
  document.addEventListener("paste", (e) => {
    const fs = [...((e.clipboardData && e.clipboardData.files) || [])].filter((f) => isImg(f) || isPdf(f));
    if (!fs.length) return; e.preventDefault(); inbound(fs);
  });
  let dragN = 0;
  const hasFiles = (e) => e.dataTransfer && [...(e.dataTransfer.types || [])].includes("Files");
  document.addEventListener("dragenter", (e) => { if (!hasFiles(e)) return; e.preventDefault(); dragN++; $("app").classList.add("v-drag"); });
  document.addEventListener("dragover", (e) => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } });
  document.addEventListener("dragleave", (e) => { if (!hasFiles(e)) return; dragN = Math.max(0, dragN - 1); if (!dragN) $("app").classList.remove("v-drag"); });
  document.addEventListener("drop", (e) => { if (!hasFiles(e)) return; e.preventDefault(); dragN = 0; $("app").classList.remove("v-drag"); inbound([...e.dataTransfer.files]); });
  // shared from another app (Android): the service worker parked the images in "share"
  (function waitShare() {
    if (!store) return setTimeout(waitShare, 300);
    const q = location.search, nosw = /[?&]share=nosw/.test(q);
    if (/[?&]share=/.test(q)) { try { history.replaceState(null, "", location.pathname); } catch (e) {} }
    // the photo went to the web page while CAJA was still installing/updating on this phone
    if (/[?&]share=1/.test(q)) ocrWarm();
    if (nosw) say("No me llegó lo que compartiste porque CAJA se estaba actualizando en este celular. <b>Vuelve a compartirlo ahora</b>: ya quedó lista.");
    takeShared().then(() => { if (/[?&]share=1/.test(q) && !vBusy && !vQueue.length) setTimeout(takeShared, 900); });   // a slow phone: look once more
  })();
  // the voucher reader (~10 MB) is downloaded ahead of time, on Wi-Fi, so the first voucher reads fast and offline
  setTimeout(() => {
    try {
      const c = navigator.connection; if (navigator.onLine === false || (c && (c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType || "")))) return;
      return; // en MANDO el lector se baja recién cuando lees tu primer voucher
      if (localStorage.getItem("caja-ocr-warm") === "35") return;
      const run = () => Promise.all(["lib/ocr/tesseract.min.js", "lib/ocr/worker.min.js", "lib/ocr/tesseract-core-simd-lstm.wasm.js", "lib/ocr/spa.traineddata.gz"].map((u) => fetch(u).then((r) => { if (!r.ok) throw 0; return r.blob(); })))
        .then(() => { try { localStorage.setItem("caja-ocr-warm", "35"); } catch (e) {} }).catch(() => {});
      (window.requestIdleCallback || ((f) => setTimeout(f, 1)))(run);
    } catch (e) {}
  }, 8000);
  // "Enviar enlace al otro equipo": CAJA opened with #enlace=CAJA2-… → connect sheet with the code filled in, only the PIN left
  (function enlace() {
    const m = location.hash.match(/[#&]enlace=([^&]+)/); if (!m) return;
    const code = decodeURIComponent(m[1]);
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    const go = () => { if (!store) return setTimeout(go, 300);
      if (getJb() || getSb()) return toast("Este equipo ya está sincronizado.");
      syncSheet(); const ci = $("codeIn"); if (!ci) return; ci.value = code;
      $("codeMsg").textContent = "Escribe el PIN de 6 números que muestra tu otro equipo y toca Conectar.";
      setTimeout(() => { try { $("pinIn").focus(); } catch (e) {} }, 300); };
    setTimeout(go, 500);
  })();
  // home-screen shortcuts (long-press the CAJA icon): ./?a=gasto · voucher · varias · movs
  (function shortcut() {
    const a = (location.search.match(/[?&]a=(\w+)/) || [])[1]; if (!a) return;
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
    const go = () => { if (!store) return setTimeout(go, 300); 
      if (a === "movs" || a === "inicio") return setVista(a, true);
      if (["gasto", "ingreso", "voucher", "varias", "resumenwa"].includes(a)) runAction(a); };
    setTimeout(go, 400);
  })();
  // an older service worker also pings the windows already open: wait, because that window is usually being
  // replaced by the new one (?share=1), and taking the images here would leave the new one empty
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", (e) => { if (e.data === "caja-share") setTimeout(() => { if (document.visibilityState === "visible") takeShared(); }, 2500); });
  $("eye").addEventListener("click", () => { privacy = !privacy; try { localStorage.setItem("caja-priv", privacy ? "1" : "0"); } catch (e) {} applyPrefs(); });
  $("collapse").addEventListener("click", (e) => { e.stopPropagation(); collapsed = !collapsed; try { localStorage.setItem("caja-col3", collapsed ? "1" : "0"); } catch (er) {} applyPrefs(); });
  // compact balance in the chat: tap it to open the full card
  $("summary").addEventListener("click", (e) => { if (!$("summary").classList.contains("collapsed") || flow || e.target.closest("button, .tc")) return; collapsed = false; try { localStorage.setItem("caja-col3", "0"); } catch (er) {} buzz(6); applyPrefs(); });
  $("plus").addEventListener("click", () => ($("sheet").hidden ? openSheet("acciones") : closeSheet()));
  // one recuento (most people): the name opens the cloud/backup status instead of a list of one
  $("bookPill").addEventListener("click", () => (libros.length > 1 ? openSheet("libros") : syncSheet()));
  $("sync").addEventListener("click", (e) => { e.stopPropagation(); syncSheet(); });
  $("scrim").addEventListener("click", closeSheet);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
  $("tc").addEventListener("click", () => runAction("tc"));
  $("saldo").addEventListener("click", () => { if (!rate()) return; showAlt = !showAlt; shown = null; buzz(6); render(); });
  $("spark").addEventListener("click", chartSheet);
  // swipe the summary to move between accounts
  let sx = null, sy = null;
  $("summary").addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  $("summary").addEventListener("touchend", (e) => {
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5 && !e.target.closest(".cards")) switchAccount(dx < 0 ? 1 : -1);
  }, { passive: true });
  document.addEventListener("keydown", (e) => {
    if ((e.target instanceof Element && e.target.closest("input, textarea, select")) || !$("sheet").hidden) return;
    if (e.key === "ArrowRight") switchAccount(1); else if (e.key === "ArrowLeft") switchAccount(-1);
  });
  // tap a receipt to open its details
  $("chat").addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    const rc = e.target.closest(".rc[data-rc]"); if (!rc) return;
    const id = rc.dataset.rc; const opening = !expanded.has(id);
    opening ? expanded.add(id) : expanded.delete(id);
    keepScroll = true; buzz(6); render();
    if (opening) { const el = document.querySelector(`.rc[data-rc="${CSS.escape(id)}"]`); if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
  });

  $("toBottom").insertAdjacentHTML("beforeend", svgI("down", 2.2));
  $("toBottom").addEventListener("click", () => { unread = 0; const c = $("chat"); c.scrollTo({ top: c.scrollHeight, behavior: "smooth" }); });
  $("chat").addEventListener("scroll", () => { if (nearBottom()) unread = 0; paintToBottom(); }, { passive: true });
  document.addEventListener("pointerdown", () => { lastAct = Date.now(); }, { capture: true, passive: true });
  const formState = () => $("form").classList.toggle("has-text", !!$("entrada").value.trim());
  $("entrada").addEventListener("input", formState);
  // ---------- v54: interactions (ripple, tilt, live send button) ----------
  (() => {
    const RM = matchMedia("(prefers-reduced-motion: reduce)");
    document.addEventListener("pointerdown", (e) => {
      if (RM.matches) return;
      const el = e.target.closest && e.target.closest(".opt, .tb-plus, #form .send, .acard, .cl-row, .h-card button");
      if (!el) return;
      const r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, sp = document.createElement("span");
      sp.className = "rip"; sp.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
      el.append(sp); setTimeout(() => sp.remove(), 650);
    }, { passive: true });
    const tiltOn = (e) => {
      if (RM.matches) return; const c = e.target.closest && e.target.closest(".summary .sum-main"); if (!c) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) return;
      c.classList.add("tilting"); c.style.setProperty("--ry", ((x - .5) * 8).toFixed(2) + "deg"); c.style.setProperty("--rx", ((.5 - y) * 6).toFixed(2) + "deg");
      c.style.setProperty("--gx", (x * 100).toFixed(0) + "%"); c.style.setProperty("--gy", (y * 100).toFixed(0) + "%");
    };
    const tiltOff = () => { const c = document.querySelector(".summary .sum-main.tilting"); if (!c) return; c.classList.remove("tilting"); ["--rx", "--ry", "--gx", "--gy"].forEach((k) => c.style.removeProperty(k)); };
    document.addEventListener("pointermove", tiltOn, { passive: true });
    document.addEventListener("pointerup", tiltOff, { passive: true }); document.addEventListener("pointercancel", tiltOff, { passive: true });
    document.addEventListener("pointerleave", tiltOff, { passive: true });
    document.addEventListener("mouseout", (e) => { if (!e.relatedTarget || !(e.relatedTarget.closest && e.relatedTarget.closest(".summary .sum-main"))) tiltOff(); }, { passive: true });
    const inp = $("entrada"), form = $("form");
    const live = () => form.classList.toggle("has-text", !!inp.value.trim());
    inp.addEventListener("input", live); live();
    new MutationObserver(live).observe(inp, { attributes: true });
    form.addEventListener("submit", () => setTimeout(live, 0));
  })();

  // long press (or right click) on a message: its options, like WhatsApp
  let holdT = null, holdEl = null, held = false;
  const msgMenu = (row) => {
    const id = row && row.dataset.id; if (!id) return false;
    if (id.startsWith("n")) { notaSheet(id); return true; }
    if (movs.some((m) => m.id === id)) { expanded.add(id); keepScroll = true; buzz(15); render(); const el = document.querySelector(`.rc[data-rc="${CSS.escape(id)}"]`); if (el) { el.scrollIntoView({ block: "nearest", behavior: "smooth" }); el.classList.add("flash"); } return true; }
    return false;
  };
  const rowOf = (t) => { const r = t.closest(".row"); if (!r) return null; if (r.dataset.id) return r; const rc = t.closest(".rc[data-rc]"); return rc ? { dataset: { id: rc.dataset.rc } } : null; };
  $("chat").addEventListener("pointerdown", (e) => {
    held = false;
    if (e.pointerType === "mouse" || e.target.closest("button, a, input")) return;
    const m = e.target.closest(".msg"); const r = m && rowOf(m); if (!r) return;
    held = false; holdEl = m; clearTimeout(holdT);
    holdT = setTimeout(() => { held = true; m.classList.add("held"); buzz(20); setTimeout(() => m.classList.remove("held"), 220); msgMenu(r); }, 480);
  });
  const cancelHold = () => { clearTimeout(holdT); holdEl = null; };
  ["pointerup", "pointercancel", "pointerleave"].forEach((k) => $("chat").addEventListener(k, cancelHold));
  $("chat").addEventListener("scroll", cancelHold, { passive: true });
  $("chat").addEventListener("contextmenu", (e) => { if (e.target.closest("a, img")) { if (held) e.preventDefault(); return; } const m = e.target.closest(".msg"); const r = m && rowOf(m); if (r) { e.preventDefault(); if (!held) msgMenu(r); } held = false; });
  $("chat").addEventListener("click", (e) => { if (held) { e.stopPropagation(); e.preventDefault(); held = false; } }, true);

  $("entrada").addEventListener("paste", (e) => {
    const tx = (e.clipboardData && e.clipboardData.getData("text")) || "";
    if (flow || tx.split(/\r?\n/).filter((l) => l.trim()).length < 2) return;
    e.preventDefault(); bulkSheet(tx);
  });
  $("form").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const v = $("entrada").value;
    if (!v.trim() || !store) return;
    $("entrada").value = ""; formState();
    clearTmp();
    if (flow) {
      if (/^(cancelar|cancela|salir)$/.test(norm(v))) { echo(v); cancelFlow(); return; }
      if (flow.input === "amount") { const a = amountIn(v); if (a) { echo(v); answer({ monto: a.v, cur: curIn(v) }); return; } }
      else if (flow.input === "text") { echo(v); answer(v.trim()); return; }
      else if (flow.input === "fecha") { echo(v); answer({ fecha: v }); return; }
      if (flow.opts && flow.opts.length) {
        const n = norm(v).replace(/[!.¡?¿]/g, "").trim();
        let i = flow.opts.findIndex((o) => norm(String(o.label)) === n);
        if (i < 0 && /^(si|ok|okey|dale|confirmo|confirmar|claro|hazlo|listo|ya|correcto|eliminalo|eliminala|elimina|eliminar|borralo|borrala|borrar|guardalo|guardar|registralo|acepto|de acuerdo)$/.test(n)) i = flow.opts.findIndex((o) => o.primary);
        if (i < 0 && /^(no|nel|mejor no|nop|cancela|cancelar|dejalo)$/.test(n)) i = flow.opts.findIndex((o) => o.val === "no");
        if (i >= 0) { chooseOpt(i, flow.step); return; }
      }
      endFlow();
    }
    handle(v);
  });
  // the calendar inside the "¿Qué fecha le pongo?" bubble
  document.addEventListener("change", (ev) => {
    const el = ev.target; if (!el.classList || !el.classList.contains("fl-date") || !el.value) return;
    if (!flow || flow.step !== +el.dataset.flstep) return;
    const [y, mo, dd] = el.value.split("-").map(Number);
    echo(new Date(y, mo - 1, dd).toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long" })); buzz(8);
    answer(el.value);
  });
  // one delegated handler for every button the app draws
  document.addEventListener("click", async (ev) => {
    const t = ev.target.closest("button");
    if (!t || !$("app").contains(t)) return;
    if (t.dataset.dl) return download(t.dataset.dl);
    if (t.dataset.share) return shareFile(t.dataset.share);
    if (t.dataset.older) { const ch = $("chat"); keepBottomGap = ch.scrollHeight - ch.scrollTop; chatLimit += 100; return render(); }
    if (t.dataset.clearfilter) { filterCat = null; return render(); }
    if (t.dataset.fijook) return fijoDone(t.dataset.fijook, true);
    if (t.dataset.fijoskip) return fijoDone(t.dataset.fijoskip, false);
    if (t.dataset.fijodel) { const f = fijos.find((x) => x.id === t.dataset.fijodel); if (!f) return; if (t.dataset.armed !== "1") { t.dataset.armed = "1"; t.textContent = "¿Quitar?"; return; } await store.save({ fijos: fijos.filter((x) => x.id !== f.id) }); return fijosSheet(); }
    if (t.dataset.gomov) {
      const x = movs.find((m) => m.id === t.dataset.gomov); if (!x) return;
      closeSheet(); if (vista !== "chat") setVista("chat", true); filterCat = null; const id = x.tipo === "tr" ? x.desde : x.cuenta; expanded.add(x.id);
      if (sel !== id) setSel(id); else render();
      setTimeout(() => { const el = document.querySelector(`.rc[data-rc="${CSS.escape(x.id)}"]`); if (el) { el.scrollIntoView({ block: "center", behavior: "smooth" }); el.classList.add("flash"); } }, 120);
      return;
    }
    if (t.dataset.recat) return recatAll(t);
    if (t.dataset.bkquick) { backupSheet(); if (!canShareFile()) setTimeout(() => { const b = $("bkDown"); if (b) b.click(); }, 120); return; }
    if (t.dataset.errlog) { try { await navigator.clipboard.writeText(localStorage.getItem("caja-errlog") || "[]"); t.textContent = "Copiado ✓ · pégalo en el chat de soporte"; } catch (e) { t.textContent = "No se pudo copiar"; } return; }
    if (t.dataset.filtercat) { filterCat = t.dataset.filtercat; closeSheet(); return render(); }
    if (t.dataset.editmov) return editMovSheet(t.dataset.editmov);
    if (t.dataset.foto) return openFoto(t.dataset.foto, t.dataset.fotomov);
    if (t.dataset.album) return openAlbum(t.dataset.album, +t.dataset.i || 0);
    if (t.dataset.nota) return notaSheet(t.dataset.nota);
    if (t.dataset.nalb || t.dataset.nvou || t.dataset.ncopy || t.dataset.ndel) return notaAction(t);
    if (t.dataset.attach) return pickVouchers(t.dataset.attach);
    if (t.dataset.mkmeta) { closeSheet(); return handle(`meta Emergencias ${t.dataset.mkmeta}`); }
    if (t.dataset.dup) {
      const m = movs.find((x) => x.id === t.dataset.dup); if (!m || !store) return;
      expanded.delete(m.id); buzz(15); closeSheet(); if (vista !== "chat") setVista("chat", true);
      if (m.tipo === "tr") return handle(m.texto, null, { cmd: "tr", monto: m.monto, cur: null, desde: m.desde, hacia: m.hacia });
      return handle(m.texto, null, { cmd: "mov", tipo: m.tipo, monto: m.monto, cur: null, desc: m.desc, cat: m.cat, ids: [m.cuenta] });
    }
    if (t.dataset.opt != null && t.dataset.step) return chooseOpt(+t.dataset.opt, +t.dataset.step);
    if (t.dataset.accdelok) { const id = t.dataset.accdelok; if (!acc(id)) return say("Esa cuenta ya no existe."); t.closest(".opts").querySelectorAll("button").forEach((b) => (b.disabled = true)); pendingDelete = null; echo("Sí, eliminar"); const name = await deleteAccount(id); return say(`Eliminé la cuenta <b>${esc(name)}</b>.`); }
    if (t.dataset.accdelno) { t.closest(".opts").querySelectorAll("button").forEach((b) => (b.disabled = true)); pendingDelete = null; echo("Cancelar"); return say("Listo, no borré nada."); }
    if (t.dataset.accdel) {
      const id = t.dataset.accdel; if (!acc(id)) return;
      if (t.dataset.armed !== "1") { t.dataset.armed = "1"; t.classList.add("armed"); t.textContent = "¿Seguro? Toca otra vez"; buzz(10); setTimeout(() => { if (t.isConnected) { t.dataset.armed = ""; t.classList.remove("armed"); t.textContent = "Eliminar"; } }, 4000); return; }
      const name = await deleteAccount(id); buzz(25); accountsSheet(); return say(`Eliminé la cuenta <b>${esc(name)}</b>.`);
    }
    if (t.dataset.accren) {
      const row = t.closest(".acc-row"); if (!row || row.querySelector(".acc-edit")) return;
      const c = acc(t.dataset.accren); const ed = document.createElement("div"); ed.className = "acc-edit";
      ed.innerHTML = `<input type="text" value="${esc(c.nombre)}" maxlength="40" aria-label="Nuevo nombre"><button type="button" data-accsave="${esc(c.id)}">Guardar</button>`;
      row.append(ed); const inp = ed.querySelector("input"); inp.focus(); inp.select();
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); ed.querySelector("button").click(); } });
      return;
    }
    if (t.dataset.accsave) {
      const id = t.dataset.accsave, v = t.parentElement.querySelector("input").value.trim(); if (!v) return;
      await store.save({ cuentas: cuentas.map((c) => (c.id === id ? { ...c, nombre: cap(v) } : c)) }); buzz(10); return accountsSheet();
    }
    if (t.dataset.rep) {
      t.closest(".opts").querySelectorAll("button").forEach((b) => (b.disabled = true));
      const pr = pendingRepeat; pendingRepeat = null; if (!pr) return;
      if (t.dataset.rep === "no") { echo("Solo esta vez"); return say("Listo, quedó solo este movimiento."); }
      echo("Sí, guardar pago fijo");
      await store.save({ fijos: [...fijos, { id: newId("f"), ...pr, last: ymKey() }] });
      return say(`<b>${esc(pr.nombre)}</b> quedó como pago fijo el día ${pr.dia} de cada mes. Este mes ya está registrado.`);
    }
    if (t.dataset.fut) {
      t.closest(".opts").querySelectorAll("button").forEach((b) => (b.disabled = true));
      const pf = pendingFuture; pendingFuture = null; if (!pf) return;
      if (t.dataset.fut === "no") { echo("Cancelar"); return say("Listo, no registré nada."); }
      const r2 = { ...pf.r, future: false };
      if (t.dataset.fut === "hoy") { delete r2.when; delete r2.whenLabel; } else r2.when = r2.alt;
      return handle(pf.text, null, r2);
    }
    if (t.dataset.debt) {
      const d = pendingDebt; t.closest(".opts").querySelectorAll("button").forEach((b) => (b.disabled = true)); pendingDebt = null;
      if (!d) return;
      if (t.dataset.debt === "later") { echo("Todavía no"); return say(`Listo, no registré nada. Cuando ${d.tipo === "debo" ? `le pagues a <b>${esc(d.quien)}</b>, escribe <b>pagué ${esc(num(d.monto))} a ${esc(d.quien)}</b>` : `<b>${esc(d.quien)}</b> te pague, escribe <b>${esc(d.quien)} me pagó ${esc(num(d.monto))}</b>`} y lo registro.`); }
      const debo = d.tipo === "debo";
      return handle(debo ? "Sí, ya le pagué" : "Sí, ya me pagó", null, { cmd: "mov", tipo: debo ? "out" : "in", monto: d.monto, cur: d.cur, desc: debo ? `Pago a ${d.quien}` : `Cobro a ${d.quien}`, cat: debo ? "Otros" : "Ingreso", ids: sel !== "all" && acc(sel) ? [sel] : [] });
    }
    if (t.dataset.action) return runAction(t.dataset.action);
    if (t.dataset.cancel) return cancelFlow();
    if (t.dataset.mov) return startFlow("delmov", { d: { id: t.dataset.mov } });
    if (t.dataset.libro) { closeSheet(); if (t.dataset.libro !== activo) setLibro(t.dataset.libro); return; }
    if (t.dataset.pick && store && pendingText) { const p = pendingText; clearTmp(); return handle(p, t.dataset.pick); }
    if (t.classList.contains("acard") && t.dataset.id) { filterCat = null; buzz(6); return setSel(t.dataset.id); }
  });

  // voice dictation where the viewer's browser supports it
  let dict = null, dictBase = "";
  (async () => {
    try { dict = window.claude && window.claude.use ? await window.claude.use("dictation") : null; } catch (e) { dict = null; }
    if (!dict) return;
    $("mic").hidden = false;
    dict.onPartial(({ text }) => { $("entrada").value = dictBase + text; });
    dict.onFinal(({ text }) => { dictBase += text + " "; $("entrada").value = dictBase; });
    dict.onState(({ state }) => { $("mic").classList.toggle("on", state === "listening"); });
  })();
  $("mic").addEventListener("click", () => {
    if (!dict) return;
    if ($("mic").classList.contains("on")) { dict.stop().catch(() => {}); return; }
    dictBase = $("entrada").value ? $("entrada").value + " " : "";
    dict.start().catch((e) => { if (e && e.code === "not_granted") $("mic").hidden = true; });
  });

  // "Instalar app" chip when the browser offers it (hosted standalone version)
  let installEvt = null;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; renderChips(); });
  window.addEventListener("appinstalled", () => { installEvt = null; renderChips(); say("¡CAJA quedó instalada! Ábrela desde tu pantalla de inicio."); });
  document.addEventListener("click", async (e) => {
    const t = e.target.closest("[data-install]"); if (!t || !installEvt) return;
    installEvt.prompt(); try { await installEvt.userChoice; } catch (er) {} installEvt = null; renderChips();
  });

  function checkBadges() {}
  window.__cajaInstall = () => installEvt;
  // laptop: the mouse wheel scrolls the shortcut row sideways
  $("chips").addEventListener("wheel", (e) => { const c = $("chips"); if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && c.scrollWidth > c.clientWidth) { c.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  const lsg = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const lss = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  $("installBtn").innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
  if (!standalone() && !window.claude) $("installBtn").hidden = false;
  window.addEventListener("beforeinstallprompt", () => { $("installBtn").hidden = false; });
  window.addEventListener("appinstalled", () => { $("installBtn").hidden = true; });
  function installSheet() {
    clearTimeout(sheetT);
    const ua = navigator.userAgent;
    const pf = window.claude ? "claude" : /FBAN|FBAV|Instagram|WhatsApp|; wv\)/i.test(ua) ? "inapp" : /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "ios" : /SamsungBrowser/.test(ua) ? "samsung" : /Android/.test(ua) ? "android" : "desk";
    const ST = {
      claude: ["Aquí dentro de Claude no se puede instalar. Abre tu link de <b>Netlify</b> en el navegador del celular.", "Ahí toca el botón de instalar (la flecha de arriba)."],
      inapp: ["Estás dentro de otra app (WhatsApp, Instagram…). Toca el menú <b>⋮</b> y elige <b>Abrir en Chrome</b> (o Safari en iPhone).", "Ya en el navegador, toca instalar."],
      ios: ["Abre el link en <b>Safari</b>.", "Toca <b>Compartir</b> (cuadrado con flecha ⬆).", "Elige <b>Agregar a pantalla de inicio</b> → <b>Agregar</b>."],
      samsung: ["Toca el menú <b>☰</b> abajo a la derecha.", "Elige <b>Agregar página a</b> → <b>Pantalla de inicio</b>."],
      android: ["Toca el menú <b>⋮</b> de Chrome.", "Elige <b>Instalar app</b> (o <b>Agregar a pantalla principal</b>).", "Si no aparece, recarga la página una vez y espera unos segundos."],
      desk: ["En Chrome o Edge, toca el ícono de <b>instalar</b> al final de la barra de direcciones.", "O menú <b>⋮</b> → <b>Transmitir, guardar y compartir</b> → <b>Instalar CAJA</b>."],
    };
    $("sheet").dataset.kind = ""; $("sheetTitle").textContent = "Instalar CAJA";
    $("sheetBody").innerHTML = (installEvt ? `<div class="opts"><button class="opt primary" type="button" id="instNow">⬇ Instalar ahora</button></div>` : `<p class="sheet-note" style="color:var(--ink)">Instálala en 2 o 3 toques:</p>`) +
      `<ol class="inst-steps">${ST[pf].map((t) => `<li><span>${t}</span></li>`).join("")}</ol>` + (pf === "claude" ? "" : `<h4 class="sheet-h4">Revisión de este sitio</h4><div class="diag" id="diag"><div>Revisando…</div></div>`);
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
    if ($("instNow")) $("instNow").onclick = async () => { const e = installEvt; if (!e) return; e.prompt(); try { await e.userChoice; } catch (er) {} installEvt = null; closeSheet(); };
    if (pf === "claude") return;
    (async () => {
      const ok = []; let man = null; try { const r = await fetch(document.querySelector('link[rel="manifest"]').href, { cache: "no-store" }); man = r.ok ? await r.json() : null; } catch (e) {}
      let ic = false; try { const r = await fetch("icon-192.png", { cache: "no-store" }); ic = r.ok; } catch (e) {}
      let sw = false; try { sw = !!(navigator.serviceWorker && (await navigator.serviceWorker.getRegistration())); } catch (e) {}
      ok.push([location.protocol === "https:" || location.hostname === "localhost", location.protocol === "https:" || location.hostname === "localhost" ? "Conexión segura (https)" : "Abre el link https de Netlify, no el archivo"]);
      ok.push([!!man, man ? "Archivo de app (manifest) encontrado" : "Falta manifest.webmanifest: sube la CARPETA completa a Netlify"]);
      ok.push([ic, ic ? "Ícono encontrado" : "Faltan los íconos: sube la carpeta completa"]);
      ok.push([sw, sw ? "Modo sin conexión activo" : "Recarga la página una vez"]);
      if ($("diag")) $("diag").innerHTML = ok.map(([g, t]) => `<div class="${g ? "ok" : "bad"}">${esc(t)}</div>`).join("");
    })();
  }
  $("installBtn").addEventListener("click", async () => { if (installEvt) { const e = installEvt; e.prompt(); try { await e.userChoice; } catch (er) {} installEvt = null; renderChips(); return; } installSheet(); });
  async function autoTc() {
    if (window.claude || !store || (tc && tc.fecha === today())) return;
    try {
      const r = await fetch("https://open.er-api.com/v6/latest/USD", { cache: "no-store" }); if (!r.ok) return;
      const j = await r.json(), v = j && j.rates && +j.rates.PEN;
      if (v > 2 && v < 6 && !(tc && tc.fecha === today())) await store.saveTc({ valor: Math.round(v * 1000) / 1000, fecha: today(), fuente: "automático" });
    } catch (e) {}
  }
  setTimeout(autoTc, 2500);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") autoTc(); });

  // ---------- v31: me deben / debo, avisos al abrir, bloqueo con PIN ----------
  ICONS.wa = '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.7z"/><path d="M9 8.5c0 3.5 2.8 6.5 6.5 6.5l1-1.6-2.1-1-1 .9c-1-.4-2-1.4-2.4-2.4l.9-1-1-2.1z" fill="currentColor" stroke="none"/>';
  const pend = (d) => Math.max(0, Math.round((d.monto - (d.pagado || 0)) * 100) / 100);
  const hace = (ts) => { const n = Math.floor((Date.now() - ts) / 864e5); return n <= 0 ? "hoy" : n === 1 ? "ayer" : n < 30 ? `hace ${n} días` : n < 60 ? "hace 1 mes" : `hace ${Math.floor(n / 30)} meses`; };
  function openSheetBody(title, html) {
    clearTimeout(sheetT);
    $("sheet").dataset.kind = ""; $("sheetTitle").textContent = title; $("sheetBody").innerHTML = html;
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
  }
  document.addEventListener("click", (ev) => {
    const t = ev.target.closest("button"); if (!t || !$("app").contains(t)) return;
    if (t.dataset.cierre) { lss("caja-avisos-mes", ymKey()); setVista("chat", true); return handle("excel del mes pasado"); }
    if (t.dataset.avisook) { lss("caja-avisos-dia", today()); lss("caja-avisos-sem", semKey()); if (new Date().getDate() <= 7) lss("caja-avisos-mes", ymKey()); buzz(6); return renderHome(); }
  });
  // ---- avisos al abrir (en Inicio) ----
  const semStart = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const semKey = () => String(semStart());
  function gastoEntre(a, b) { let s = 0; const by = new Map(); for (const m of movs) if (m.tipo === "out" && m.ts >= a && m.ts < b && acc(m.cuenta) && m.cat !== "Préstamo") { const v = toPEN(m.monto, accCur(m.cuenta)); s += v; by.set(m.cat, (by.get(m.cat) || 0) + v); } return { s, by }; }
  // ---- aviso de saldo bajo: a minimum per account, kept on this device only ("caja-min"), never in your data ----
  const minGet = () => { try { const o = JSON.parse(localStorage.getItem("caja-min") || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } };
  const minOf = (id) => +minGet()[activo + ":" + id] || 0;
  function minSet(id, v) { const o = minGet(), k = activo + ":" + id; if (v > 0) o[k] = Math.round(v * 100) / 100; else delete o[k]; try { localStorage.setItem("caja-min", JSON.stringify(o)); } catch (e) {} }
  const lowAccs = () => { const b = balances(); return cuentas.filter((c) => minOf(c.id) > 0 && (b[c.id] || 0) < minOf(c.id)).map((c) => ({ c, saldo: b[c.id] || 0, min: minOf(c.id) })); };
  let lowPrev = null, lowLib = null;
  function lowWatch() {
    let low; try { low = lowAccs(); } catch (e) { return; }
    const keys = new Set(low.map((x) => x.c.id));
    if (lowPrev && lowLib === activo) {
      const nw = low.filter((x) => !lowPrev.has(x.c.id));
      if (nw.length) {
        const x = nw[0], msg = `⚠️ ${accName(x.c.id)} bajó de ${fmt(x.min, accCur(x.c.id))}: te quedan ${fmt(x.saldo, accCur(x.c.id))}`;
        buzz([20, 60, 20]);
        setTimeout(() => toast(msg), toastUndo ? 6000 : 300);     // never covers the "Deshacer" of what was just registered
      }
    }
    lowPrev = keys; lowLib = activo;
  }
  function minSheet() {
    clearTimeout(sheetT);
    $("sheet").dataset.kind = ""; $("sheetTitle").textContent = "Aviso de saldo bajo";
    const b = balances();
    $("sheetBody").innerHTML = `<p class="sheet-note" style="font-size:14px;color:var(--ink);margin-top:0">Pon el mínimo que quieres tener en cada cuenta. Si al registrar un gasto baja de ahí, CAJA te avisa y lo muestra en Inicio. Déjalo vacío para no avisar.</p>
      ${cuentas.map((c) => `<label class="min-row"><span><b>${esc(c.nombre)}</b><small>Saldo ${esc(fmt(b[c.id] || 0, c.moneda))}</small></span><input class="ed-in" type="number" inputmode="decimal" min="0" step="any" data-min="${esc(c.id)}" value="${minOf(c.id) || ""}" placeholder="${c.moneda === "USD" ? "US$" : "S/"} mínimo"></label>`).join("")}
      <div class="opts"><button class="opt primary" type="button" id="minOk">Guardar</button></div>
      <p class="sheet-note">Se guarda solo en este equipo; tus movimientos no cambian.</p>`;
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
    $("minOk").onclick = () => {
      document.querySelectorAll("[data-min]").forEach((i) => minSet(i.dataset.min, parseFloat(String(i.value).replace(",", ".")) || 0));
      lowPrev = new Set(lowAccs().map((x) => x.c.id)); lowLib = activo;
      closeSheet(); render(); toast("Avisos de saldo guardados");
    };
  }
  // ---- cierre del mes: what came in, what went out and where, compared with the month before (first week only) ----
  function mesData(y, m) {
    const a = new Date(y, m, 1).getTime(), z = new Date(y, m + 1, 1).getTime();
    let ing = 0, gas = 0; const by = new Map();
    for (const x of movs) { if (x.ts < a || x.ts >= z || x.tipo === "tr" || !acc(x.cuenta)) continue; const v = toPEN(x.monto, accCur(x.cuenta)); if (x.tipo === "in") ing += v; else { gas += v; by.set(x.cat, (by.get(x.cat) || 0) + v); } }
    return { ing, gas, top: [...by.entries()].sort((p, q) => q[1] - p[1])[0] || null };
  }
  function avisos() {
    const out = [], now = new Date(), dia = now.getDay();
    if (!cuentas.length) return out;
    for (const x of lowAccs()) out.push({ ic: "🔻", t: `<b>${esc(x.c.nombre)}</b> está bajo tu mínimo: te quedan <b class="bad">${esc(fmt(x.saldo, x.c.moneda))}</b> (mínimo ${esc(fmt(x.min, x.c.moneda))}).`, act: `<button class="h-link" type="button" data-action="minimo">Cambiar</button>` });
    if (now.getDate() <= 7 && lsg("caja-avisos-mes", "") !== ymKey(now)) {
      const pm = new Date(now.getFullYear(), now.getMonth() - 1, 1), pp = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      const A = mesData(pm.getFullYear(), pm.getMonth()), B = mesData(pp.getFullYear(), pp.getMonth());
      if (A.ing || A.gas) {
        const ah = A.ing - A.gas, diff = B.gas > 0 ? Math.round((A.gas - B.gas) / B.gas * 100) : null;
        out.push({ ic: "🗓️", mes: 1, t: `<b>Cierre de ${esc(MESES_S[pm.getMonth()])}:</b> entró <b class="good">${esc(fmt(A.ing))}</b> y salió <b class="bad">${esc(fmt(A.gas))}</b> → ${ah >= 0 ? `ahorraste <b class="good">${esc(fmt(ah))}</b>` : `gastaste <b class="bad">${esc(fmt(-ah))}</b> más de lo que entró`}.${A.top ? ` Lo que más: ${catEmoji(A.top[0])} ${esc(A.top[0])} ${esc(fmt(A.top[1]))}.` : ""}${diff == null ? "" : diff === 0 ? ` Igual que ${esc(MESES_S[pp.getMonth()])}.` : ` Gastaste <b class="${diff < 0 ? "good" : "bad"}">${Math.abs(diff)}% ${diff < 0 ? "menos" : "más"}</b> que en ${esc(MESES_S[pp.getMonth()])}.`}`, act: `<button class="h-link" type="button" data-cierre="xlsx">Excel</button>` });
      }
    }
    if (lsg("caja-avisos-sem", "") !== semKey() && dia >= 1 && dia <= 3) {
      const s0 = semStart(), w1 = gastoEntre(s0 - 7 * 864e5, s0), w2 = gastoEntre(s0 - 14 * 864e5, s0 - 7 * 864e5);
      if (w1.s > 0) {
        const top = [...w1.by.entries()].sort((a, b) => b[1] - a[1])[0];
        const diff = w2.s > 0 ? Math.round((w1.s - w2.s) / w2.s * 100) : null;
        out.push({ ic: "📊", t: `La semana pasada gastaste <b>${esc(fmt(w1.s))}</b>${diff == null ? "" : diff === 0 ? ", igual que la anterior" : `, <b class="${diff < 0 ? "good" : "bad"}">${Math.abs(diff)}% ${diff < 0 ? "menos" : "más"}</b> que la anterior`}. Lo que más: ${catEmoji(top[0])} ${esc(top[0])} ${esc(fmt(top[1]))}.`, sem: 1 });
      }
    }
    if (lsg("caja-avisos-dia", "") !== today()) {
      const tm = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), ym = ymKey(tm), last = new Date(tm.getFullYear(), tm.getMonth() + 1, 0).getDate();
      for (const f of fijos) if (acc(f.cuenta) && Math.min(f.dia, last) === tm.getDate() && f.last !== ym && !fijoPaid(f, ym)) out.push({ ic: "⏰", t: `Mañana toca <b>${esc(f.nombre)}</b> · ${esc(fmt(f.monto, f.cur || accCur(f.cuenta)))} (${esc(accName(f.cuenta))}).` });
      if (presupuesto > 0) { const p = budgetPct(); if (p >= 0.8) out.push({ ic: p >= 1 ? "🚨" : "⚠️", t: p >= 1 ? `Te pasaste del presupuesto del mes por <b>${esc(fmt(gastoMes() - presupuesto))}</b>.` : `Ya usaste el <b>${Math.round(p * 100)}%</b> de tu presupuesto y faltan ${daysLeft()} días.` }); }
    }
    return out;
  }
  function avisosHtml() {
    const a = avisos(); if (!a.length) return "";
    return `<div class="h-card wide h-avisos"><div class="h-head"><h3>Para hoy</h3><button class="h-link" type="button" data-avisook="1">Listo ✓</button></div>${a.map((x) => `<div class="av-r"><span class="av-i">${x.ic}</span><span>${x.t}</span>${x.act || ""}</div>`).join("")}</div>`;
  }


  // ---------- avisos con la app cerrada ----------
  const PU = { app: "caja", k: "caja-push", h: "", ocu: false };
  const puGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }, puSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const pushOk = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const pushIos = () => (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) && !(matchMedia("(display-mode: standalone)").matches || navigator.standalone === true);
  const pushMine = () => { const s = getSb(), g = puGet(PU.k, null); return !!(s && g && g.uid === s.uid && pushOk() && Notification.permission === "granted"); };
  const swReady = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, n) => setTimeout(() => n(new Error("sw")), 8000))]);
  async function pushSub(crear) {
    const g = await swReady(); let s = await g.pushManager.getSubscription(); if (!crear) return s;
    const { llave } = await sb("GET", "/functions/v1/gym-avisar"), u = Uint8Array.from(atob(llave.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    if (s) { const a = s.options && s.options.applicationServerKey, b = a && new Uint8Array(a); if (!b || b.length !== u.length || b.some((v, i) => v !== u[i])) { await s.unsubscribe(); s = null; } }
    return s || g.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u });
  }
  // sube la lista de avisos solo si cambió; el servidor mira la hora y los manda
  async function pushUp(force) {
    if (!pushMine() || PU.ocu && !force) return;
    const s = (await pushSub(false)) || (await pushSub(true)), j = s.toJSON(), ag = pushAgenda().sort((a, b) => a[0] - b[0]).slice(0, 150), h = s.endpoint + JSON.stringify(ag);
    if (!force && h === PU.h) return;
    await sb("POST", "/rest/v1/gym_avisos?on_conflict=user_id,endpoint", { user_id: getSb().uid, endpoint: s.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, agenda: ag }, { Prefer: "resolution=merge-duplicates,return=minimal" }); PU.h = h;
  }
  // devuelve "" si quedaron activos, o la razón en palabras simples
  async function pushOn() {
    if (pushIos()) return "En iPhone los avisos funcionan con la app instalada: en Safari toca Compartir y «Agregar a inicio». Luego ábrela desde su ícono.";
    if (!pushOk()) return "Este navegador no permite avisos. Prueba con Chrome.";
    let p; try { p = await Notification.requestPermission(); } catch (e) { p = "denied"; }
    if (p === "denied") return "Los avisos de CAJA están bloqueados. Ábrelos en los ajustes de tu celular: Notificaciones, CAJA.";
    if (p !== "granted") return "Falta tu permiso. Toca otra vez y elige «Permitir».";
    const s = getSb(); if (!s) return "Entra con tu cuenta en Sincronizar para que lleguen con la app cerrada.";
    PU.ocu = true;
    try { await pushSub(true); puSet(PU.k, { uid: s.uid }); await pushUp(true); return ""; }
    catch (e) { puSet(PU.k, null); return e && e.status === 0 ? "No hay internet. Prueba cuando tengas señal." : e && e.status === 401 ? "Tu sesión venció. Entra otra vez a tu cuenta." : "Tu equipo no dejó activarlos. Prueba otra vez en un momento."; }
    finally { PU.ocu = false; }
  }
  async function pushOff() {
    puSet(PU.k, null); PU.h = ""; if (!pushOk()) return;
    try { const s = await Promise.race([pushSub(false), new Promise((r) => setTimeout(() => r(null), 3000))]); if (!s) return; if (getSb()) await sb("DELETE", `/rest/v1/gym_avisos?user_id=eq.${getSb().uid}&endpoint=eq.${encodeURIComponent(s.endpoint)}`).catch(() => {}); await s.unsubscribe(); } catch (e) {}
  }
  async function pushTest() {
    try { await pushUp(true); const s = await pushSub(false); if (!s) return "Actívalos otra vez."; await sb("POST", "/functions/v1/gym-avisar", { endpoint: s.endpoint, app: PU.app }); return "Te mandé uno de prueba. Llega en unos segundos."; }
    catch (e) { return e && e.status === 429 ? "Espera unos segundos y prueba otra vez." : e && e.status === 0 ? "No hay internet. Prueba cuando tengas señal." : "No se pudo enviar. Apágalos y vuelve a activarlos."; }
  }
  const puDia = (n = 0, base = new Date()) => { const d = new Date(base); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const puSeg = (f, h) => Math.round(new Date(f + "T" + (h || "09:00") + ":00").getTime() / 1000);
  ["caja-puente", "caja-puente-salen", "caja-cuotas-ok", "caja-cuotas-env"].forEach((k) => puSet(k, null));
  const puTodo = () => { pushUp().catch(() => {}); };
  setTimeout(puTodo, 4000); setInterval(() => { if (document.visibilityState === "visible") puTodo(); }, 60000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") setTimeout(puTodo, 1500); else pushUp().catch(() => {}); });

  const NIDO = window.parent.NIDO;
  { const s = $("sheet"), ve = () => NIDO.tapa(!s.hidden); new MutationObserver(ve).observe(s, { attributes: true, attributeFilter: ["hidden"] }); }
  window.APP = {
    lista: () => !!store, comparte: takeShared,
    /* Fotos de tareas: usan el mismo lugar, la misma nube y la misma copia que los vouchers. */
    async fotoNueva(file) { const ph = await preparePhoto(file), key = "ft" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); await fotoPut(key, { blob: ph.full, thumb: ph.thumb, w: ph.w, h: ph.h, ts: Date.now(), name: String(file.name || "").slice(0, 80) }); return key; },
    fotoVer: (k, q) => fotoUrl(k, q), fotoSuelta: (k) => dropFoto(k),
    async copia() { const { blob } = await makeBackup(); return JSON.parse(await blob.text()); },
    async repone(j) { await store.replaceAll(j.docs); if (j.fotos) await restoreFotos(j.fotos).catch(() => 0); render(); }, vista: setVista, accion: runAction, ojo: () => $("eye").click(), oculto: () => document.body.classList.contains("privacy") || !!document.querySelector(".privacy"),
    estado: () => { const b = balances(); return { cuentas: cuentas.map((c) => ({ id: c.id, nombre: c.nombre, moneda: accCur(c.id), saldo: b[c.id] || 0, color: accColor(c.id) })), fija: (() => { const c = laFija(); return c && { id: c.id, nombre: c.nombre, moneda: accCur(c.id), marcada: !!c.fija }; })(), total: totalEn(), tc: rate() || 0, plan: cuentas.length ? planHoy() : null,
      fijos: fijoFechas(1).filter((x) => x.f.tipo === "out").map(({ f, d }) => ({ id: f.id, f: d, t: f.nombre, m: f.monto, mon: f.cur || accCur(f.cuenta) })), ult: movs.reduce((a, m) => (!a || m.ts > a.ts ? m : a), null) }; },
    async ponFija(id) { await store.save({ cuentas: cuentas.map(({ fija, ...c }) => (c.id === id ? { ...c, fija: true } : c)) }); render(); },
    ponTC: (v) => store.saveTc({ valor: v, fecha: today(), fuente: "manual" }), enFija: (v, c) => enFija(v, c), comparteMov: (id) => compartirMov(id),
    futuro: (n) => ({ ritmo: ritmoDia(), fijos: cuentas.length ? fijoFechas(n).map(({ f, d }) => ({ id: f.id, f: d, t: f.nombre, m: f.monto, pen: enFija(f.monto, f.cur || accCur(f.cuenta)), sol: toPEN(f.monto, f.cur || accCur(f.cuenta)), cuenta: f.cuenta, mia: f.cuenta === laFija().id, mon: f.cur || accCur(f.cuenta), tipo: f.tipo })) : [] }),
    dia: (d, cta) => { const l = movs.filter((m) => puDia(0, new Date(m.ts)) === d && acc(m.cuenta) && (!cta || m.cuenta === cta)).sort((a, b) => a.ts - b.ts), s = (t) => l.filter((m) => m.tipo === t).reduce((a, m) => a + (cta ? m.monto : toPEN(m.monto, accCur(m.cuenta))), 0); return { l: l.map((m) => ({ id: m.id, t: m.desc, tipo: m.tipo, m: m.monto, mon: accCur(m.cuenta), c: (acc(m.cuenta) || {}).nombre || "", min: new Date(m.ts).getHours() * 60 + new Date(m.ts).getMinutes() })), g: s("out"), i: s("in") }; },
    meses(n, cta) { const h = new Date(), R = [...Array(n)].map((_, i) => { const d = new Date(h.getFullYear(), h.getMonth() - n + 1 + i, 1); return { m: puDia(0, d).slice(0, 7), g: 0, i: 0 }; }); movs.forEach((m) => { if (m.tipo === "tr" || !acc(m.cuenta) || (cta && m.cuenta !== cta)) return; const z = R.find((y) => y.m === puDia(0, new Date(m.ts)).slice(0, 7)); if (z) z[m.tipo === "out" ? "g" : "i"] += (cta ? m.monto : toPEN(m.monto, accCur(m.cuenta))); }); return R; },
    grandes: (h, cta) => movs.filter((m) => m.tipo === "out" && acc(m.cuenta) && (!cta || m.cuenta === cta) && puDia(0, new Date(m.ts)).slice(0, 7) === h).sort((a, b) => toPEN(b.monto, accCur(b.cuenta)) - toPEN(a.monto, accCur(a.cuenta))).slice(0, 5).map((m) => ({ id: m.id, t: m.desc, cat: m.cat, tipo: m.tipo, m: m.monto, mon: accCur(m.cuenta), f: puDia(0, new Date(m.ts)) })),
    semana(h, cta) { const S = Array(7).fill(0); movs.forEach((m) => { const d = new Date(m.ts); if (m.tipo === "out" && acc(m.cuenta) && (!cta || m.cuenta === cta) && puDia(0, d).slice(0, 7) === h) S[(d.getDay() + 6) % 7] += (cta ? m.monto : toPEN(m.monto, accCur(m.cuenta))); }); return S; },
    porCat: (h = puDia().slice(0, 7), cta) => { const o = {}; movs.forEach((m) => { if (m.tipo === "out" && acc(m.cuenta) && (!cta || m.cuenta === cta) && puDia(0, new Date(m.ts)).slice(0, 7) === h) o[m.cat || "Otros"] = (o[m.cat || "Otros"] || 0) + (cta ? m.monto : toPEN(m.monto, accCur(m.cuenta))); }); return Object.entries(o).map(([c, v]) => ({ c, v })).sort((a, b) => b.v - a.v); },
    resumen: () => ({ mes: gastoMes(), fotos: movs.filter((m) => m.foto).length, n: movs.length }), aPEN: (v, c) => toPEN(v, c), edita: (id) => editMovSheet(id), cats: () => [...new Set([...CATS.map((c) => c.n), "Otros"])].filter((c) => c !== "Ingreso"),
    lista_: (n) => movs.slice().sort((a, b) => b.ts - a.ts).slice(0, n).map((m) => ({ id: m.id, ci: m.tipo === "tr" ? "" : m.cuenta, de: m.desde, ha: m.hacia, md: m.montoDest ?? m.monto, t: m.desc, cat: m.tipo === "tr" ? "" : m.cat, tipo: m.tipo, m: m.monto, mon: accCur(m.tipo === "tr" ? m.desde : m.cuenta), c: m.tipo === "tr" ? `${accName(m.desde)} a ${accName(m.hacia)}` : accName(m.cuenta), f: puDia(0, new Date(m.ts)) })),
    uno: (id) => { const m = movs.find((x) => x.id === id), d = m && new Date(m.ts); return m ? { t: m.desc, cat: m.tipo === "tr" ? "" : m.cat, tipo: m.tipo, m: m.monto, mon: accCur(m.tipo === "tr" ? m.desde : m.cuenta), c: m.tipo === "tr" ? `${accName(m.desde)} a ${accName(m.hacia)}` : accName(m.cuenta), f: puDia(0, d), min: d.getHours() * 60 + d.getMinutes(), op: m.op || "", foto: !!m.foto } : null; },
    pasa: (m, desde, hacia) => store.add({ ts: Date.now(), tipo: "tr", monto: m, montoDest: null, orig: null, desc: "", cat: "Transferencia", texto: "", desde, hacia }),
    async creaCuenta(nombre, inicial, moneda) { if (cuentas.some((c) => window.parent.NIDO.norma(c.nombre) === window.parent.NIDO.norma(nombre))) return false; await store.save({ cuentas: [...cuentas, { id: newId(), nombre, inicial, moneda }] }); render(); return true; },
    busca: (q) => movs.filter((m) => !q || q.every((w) => window.parent.NIDO.norma([m.desc, m.cat, m.monto, (acc(m.cuenta) || {}).nombre].join(" ")).includes(w))).sort((a, b) => b.ts - a.ts).slice(0, 12).map((m) => ({ id: m.id, t: m.desc, m: m.monto, mon: accCur(m.cuenta), tipo: m.tipo, f: puDia(0, new Date(m.ts)), c: (acc(m.cuenta) || {}).nombre || "" })),
    metas: () => metas.map((g) => ({ ...g, cuenta: metaDe(g) })), async ponMeta(g) { await store.save({ metas: g.id && metas.some((x) => x.id === g.id) ? metas.map((x) => (x.id === g.id ? { ...x, ...g } : x)) : [...metas, { id: newId(), ...g }] }); render(); }, async quitaMeta(id) { await store.save({ metas: metas.filter((x) => x.id !== id) }); render(); },
    presupuesto: () => presupuesto, limites: () => ({ ...limites }), async ponTopes(p, l) { await store.save({ presupuesto: p, limites: l }); render(); },
    frecuentes() { const d = Date.now() - 6048e6, o = {}; movs.forEach((m) => { if (m.tipo !== "out" || m.ts < d || !acc(m.cuenta) || !m.desc || esFijo(m)) return; const k = window.parent.NIDO.norma(m.desc), x = o[k] || (o[k] = { n: 0, ts: 0 }); x.n++; if (m.ts > x.ts) Object.assign(x, { ts: m.ts, t: m.desc, m: m.monto, mon: accCur(m.cuenta), cuenta: m.cuenta, cat: m.cat }); }); return Object.values(o).sort((a, b) => b.n - a.n || b.ts - a.ts).slice(0, 6); },
    crudo: (id) => { const m = movs.find((x) => x.id === id); return m ? { tipo: m.tipo, m: m.monto, t: m.desc, cat: m.cat, cuenta: m.cuenta, mon: accCur(m.cuenta) } : null; },
    fmt: (v, c = "PEN") => fmt(v, c), pagaFijo: (id) => fijoDone(id, true),
    async anota({ tipo, m, t, cat, cuenta, texto, f }) { const h = puDia(), ts = f && f < h ? new Date(f + "T12:00").getTime() : Date.now(); return store.add({ ts, tipo, monto: Math.round(m * 100) / 100, desc: t, cat: cat || catOf(t, tipo), texto: texto || t, cuenta }); },
    fijosN: () => fijos.map((f) => f.nombre),
    async ponFijo({ t, m, dia, cuenta, ya, tipo = "out" }) { const id = newId("f"); await store.save({ fijos: [...fijos, { id, nombre: cap(t), monto: m, cur: null, dia, cuenta, tipo, cat: tipo === "in" ? "Ingreso" : catOf(t, "out"), last: ya ? ymKey() : "" }] }); render(); return id; },
    async quitaFijo(id) { await store.save({ fijos: fijos.filter((f) => f.id !== id) }); render(); },
    entero: (id) => { const m = movs.find((x) => x.id === id); if (!m) return null; const { id: _, ...o } = m; return JSON.parse(JSON.stringify(o)); }, devuelve: (m) => store.add(m),
    quita: async (id) => { if (movs.some((x) => x.id === id)) await store.remove(id); },
    lee: (t) => { try { return interpret(t); } catch (e) { return null; } }, chat: (t) => { setVista("chat", true); return handle(t); },
    agenda: () => pushAgenda().map((x) => ["caja", ...x]), entra: (j) => sbJoin(j, () => {}), token: sbToken, sesion: getSb, sale: () => setSb(null), pinta: render,
  };
  const AVP = () => ({ fijos: true, diario: true, ...puGet("caja-avisos-pref", {}) });
  const fijoFechas = (n) => { const o = [], h = new Date(); for (let k = 0; k < n; k++) { const y = h.getFullYear(), m = h.getMonth() + k, last = new Date(y, m + 1, 0).getDate(); for (const f of fijos) { if (!acc(f.cuenta)) continue; const d = new Date(y, m, Math.min(f.dia, last)), ym = ymKey(d); if (f.last === ym || fijoPaid(f, ym)) continue; o.push({ f, d: puDia(0, d) }); } } return o; };
  function pushAgenda() {
    const o = [], P = AVP(), ya = Date.now() / 1000 + 30, t = puDia(), pon = (seg, k, a, b) => { if (seg > ya) o.push([seg, String(k).slice(-20), String(a).slice(0, 80), String(b).slice(0, 200)]); };
    if (P.fijos) for (const { f, d } of fijoFechas(2)) pon(puSeg(d), f.id, `${f.tipo === "out" ? "Hoy toca pagar" : "Hoy te toca cobrar"}: ${f.nombre}`, `${fmt(f.monto, f.cur || accCur(f.cuenta))}. Ábreme para anotarlo con un toque.`);
    if (P.diario && cuentas.length) for (let i = 0; i < 7; i++) { if (!i && movs.some((m) => ymdOf(m.ts) === t)) continue; pon(puSeg(puDia(i), "20:30"), "diario", "¿Gastaste algo hoy?", "Anótalo en un toque o sube el voucher."); }
    return o;
  }
  const avisaHtml = () => (!pushMine() && getSb() && pushOk() && Notification.permission !== "denied" && fijos.length && !puGet("caja-avisos-visto", 0) ? `<button class="avi" type="button" data-action="avisos">${svgI("avisos", 1.5)}<span>Activa los avisos y no se te pasa ningún pago</span>${FLE}</button>` : "");
  function avisosSheet(nota) {
    const on = pushMine(), P = AVP(), chk = (k, a, b) => `<label class="av-op"><input type="checkbox" data-avp="${k}" ${P[k] ? "checked" : ""}><span><b>${a}</b><small>${b}</small></span></label>`;
    openSheetBody("Avisos", `<p class="sheet-note" style="font-size:15px;color:var(--ink);margin-top:0">${on ? "<b>Activos en este equipo.</b> Llegan aunque CAJA esté cerrada." : "Te aviso en tu celular aunque CAJA esté cerrada."}</p>${chk("fijos", "Pagos fijos", "A las 9:00 a. m. del día que tocan")}${chk("diario", "Anotar mis gastos", "A las 8:30 p. m., solo si no anotaste nada")}
      <div class="opts row" style="margin-top:14px">${on ? `<button class="opt primary" type="button" id="avTest">Enviar una prueba</button><button class="opt" type="button" id="avOff">Apagar</button>` : `<button class="opt primary" type="button" id="avOn">Activar avisos</button>${getSb() ? "" : `<button class="opt" type="button" data-action="sincronizar">Entrar a mi cuenta</button>`}`}</div><p class="sheet-note" id="avMsg" role="status">${esc(nota || "")}</p>`);
    puSet("caja-avisos-visto", 1);
    document.querySelectorAll("[data-avp]").forEach((c) => { c.onchange = () => { puSet("caja-avisos-pref", { ...AVP(), [c.dataset.avp]: c.checked }); pushUp().catch(() => {}); }; });
    if ($("avOn")) $("avOn").onclick = async () => { $("avMsg").textContent = "Activando…"; const mal = await pushOn(); if (mal) { if ($("avMsg")) $("avMsg").textContent = mal; return; } avisosSheet("Activados."); const m = await pushTest(); if ($("avMsg")) $("avMsg").textContent = m; render(); };
    if ($("avTest")) $("avTest").onclick = async () => { $("avMsg").textContent = "Enviando…"; const m = await pushTest(); if ($("avMsg")) $("avMsg").textContent = m; };
    if ($("avOff")) $("avOff").onclick = async () => { $("avMsg").textContent = "Apagando…"; await pushOff(); avisosSheet("Apagados en este equipo."); };
  }

  // ---------- v30: Inicio, Movimientos, botón Registrar, presupuesto y deshacer ----------
  ICONS.avisos = '<path d="M6 17v-6a6 6 0 0 1 12 0v6l1.500 1.500h-15z"/><path d="M10 21h4"/>';
  ICONS.home = '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>';
  ICONS.list = '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/>';
  ICONS.chat = '<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z"/>';
  ICONS.scan = '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>';
  ICONS.presupuesto = '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>';
  ICONS.barras = '<path d="M5.500 11v7M12 5.500v12.500M18.500 14v4"/>'; ICONS.gasto = '<path d="M7 17 17 7M9 7h8v8"/>'; ICONS.ingreso = '<path d="M17 7 7 17M7 9v8h8"/>';
  ICONS.plus = ICONS.plus || '<path d="M12 5v14M5 12h14"/>';
  document.querySelectorAll("[data-ico]").forEach((el) => { el.innerHTML = svgI(el.dataset.ico, el.dataset.ico === "plus" ? 2 : 1.5); });
  const VISTAS = ["inicio", "movs", "vou", "chat", "ana"];
  function setVista(v, quiet) { window.parent.NIDO.enVista("caja", v);
    if (!VISTAS.includes(v)) v = "inicio";
    const was = vista; vista = v;
    if (v === "chat" && was !== "chat") chatDesde = Date.now();
    $("app").dataset.vista = v;
    $("home").hidden = v !== "inicio"; $("movsView").hidden = v !== "movs"; $("anaView").hidden = v !== "ana"; $("vouView").hidden = v !== "vou"; if (v === "vou" && was !== "vou") vou.n = 24;
    document.querySelectorAll(".tb[data-vista]").forEach((b) => { if (b.dataset.vista === v) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    if (v === "chat") { $("tbDot").hidden = true; porVer = ""; }
    if (!quiet) buzz(6);
    render();
    if (v === "chat" && was !== "chat") { const c = $("chat"); requestAnimationFrame(() => { c.scrollTop = c.scrollHeight; }); }
    if (v === "movs" && was !== "movs") $("mvList").scrollTop = 0;
  }
  function renderVista() {
    if (vista === "inicio") renderHome();
    else if (vista === "movs") renderMovs();
    else if (vista === "ana") renderAna();
    else if (vista === "vou") renderVou();
  }
  // ---- presupuesto del mes (todas las cuentas del recuento, en soles) ----
  function gastoMes() {
    const ms = monthStart(); let s = 0;
    for (const m of movs) if (m.tipo === "out" && m.ts >= ms && acc(m.cuenta) && m.cat !== "Préstamo") s += toPEN(m.monto, accCur(m.cuenta));
    return s;
  }
  function budgetPct() { return presupuesto > 0 ? gastoMes() / presupuesto : 0; }
  function budgetNote(before) {
    if (!(presupuesto > 0)) return "";
    const p = budgetPct();
    if (p >= 1 && before < 1) return " · ¡Pasaste tu presupuesto del mes!";
    if (p >= 0.8 && before < 0.8) return ` · Ya usaste el ${Math.round(p * 100)}% del presupuesto`;
    return "";
  }
  function budgetSheet() {
    clearTimeout(sheetT);
    $("sheet").dataset.kind = ""; $("sheetTitle").textContent = "Presupuesto del mes";
    const g = gastoMes();
    $("sheetBody").innerHTML = `<p class="sheet-note" style="color:var(--ink)">¿Cuánto quieres gastar como máximo cada mes en <b>${esc(libro(activo).nombre)}</b>? Cuento los gastos de todas tus cuentas${hasUSD() ? " (los dólares, al tipo de cambio)" : ""}.</p>
      <label class="bud-in"><span>S/</span><input id="budIn" type="number" inputmode="decimal" min="0" step="10" placeholder="1500" value="${presupuesto > 0 ? presupuesto : ""}"></label>
      <p class="sheet-note">Este mes llevas gastado <b>${esc(fmt(g))}</b>. Te aviso cuando llegues al 80% y si te pasas.</p>
      <p class="sheet-note" id="budMsg"></p>
      <div class="opts row">${presupuesto > 0 ? `<button class="opt" type="button" id="budDel">Quitar</button>` : `<button class="opt" type="button" id="budNo">Cancelar</button>`}<button class="opt primary" type="button" id="budOk">Guardar</button></div>`;
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); setTimeout(() => $("budIn").focus(), 250); });
    const save = async (v) => { await store.save({ presupuesto: v }); closeSheet(); buzz(12); toast(v > 0 ? `Presupuesto: ${fmt(v)} al mes` : "Presupuesto quitado"); };
    $("budOk").onclick = () => { const v = Math.round(parseFloat(String($("budIn").value).replace(",", ".")) * 100) / 100; if (!(v > 0)) { $("budMsg").textContent = "Escribe un monto mayor que 0."; return; } save(v); };
    $("budIn").onkeydown = (e) => { if (e.key === "Enter") $("budOk").click(); };
    if ($("budDel")) $("budDel").onclick = () => save(0);
    if ($("budNo")) $("budNo").onclick = closeSheet;
  }
  // ---- Inicio ----
  function syncLine() {
    const s = $("sync"), local = s.classList.contains("local"), err = s.classList.contains("err");
    if (local) return `<div class="h-sync warn wide"><i></i><span>Guardado solo en este equipo</span><button class="h-link" type="button" data-action="sincronizar">Respaldar</button></div>`;
    if (err) return `<div class="h-sync warn wide"><i></i><span>Sin conexión: lo nuevo se guarda aquí y se sube al volver el internet.</span></div>`;
    const t = syncInfo.last;
    if (!t) return `<div class="h-sync wide"><i></i><span>Conectando con la nube…</span></div>`;
    const min = Math.round((Date.now() - t) / 60000);
    const when = min < 1 ? "hace un momento" : min < 60 ? `hace ${min} min` : `a las ${hhmm(t)}`;
    return `<div class="h-sync wide"><i></i><span>Respaldado en la nube ${esc(when)} · celular y laptop al día</span></div>`;
  }
  // data only on this device and no backup for a week → say it plainly, with the fix one tap away
  function protectHtml() {
    const s = $("sync"); if (!s || !s.classList.contains("local") || movs.length < 3) return "";
    let last = 0; try { last = +localStorage.getItem("caja-bk-last") || 0; } catch (e) {}
    if (Date.now() - last < 7 * 864e5) return "";
    return `<div class="h-card wide h-protect"><span class="hp-i">🛡️</span><span class="hp-t"><b>Protege tus datos</b><small>${last ? `Tu último respaldo fue ${esc(hace(last))}.` : "Aún no tienes respaldo."} Si se borra el navegador o cambias de página, se pierden.</small></span><div class="hp-b"><button class="opt primary" type="button" data-action="sincronizar">Guardar en la nube</button><button class="opt" type="button" data-bkquick="1">${canShareFile() ? "Guardar en Drive" : "Descargar respaldo"}</button></div></div>`;
  }
  // ---- v82: cuánto puedes gastar hoy y cómo vas a cerrar el mes ----
  const esFijo = (m) => m.cat === "Deudas" || m.cat === "Pagos" || /\(pago fijo\)$/.test(m.texto || "");
  const diaIni = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  // Las cuentas no se suman: el saldo, el plan y el pronóstico salen solo de la cuenta fijada, en su moneda.
  const laFija = () => cuentas.find((c) => c.fija) || cuentas[0] || null;
  const enFija = (v, cur) => { const k = accCur((laFija() || {}).id); return (cur || "PEN") === k ? v : k === "PEN" ? toPEN(v, cur) : rate() ? v / rate() : 0; };
  const metaDe = (g) => { if (g.cuenta && acc(g.cuenta)) return g.cuenta; const b = balances(); return cuentas.reduce((a, c) => (a === null || toPEN(b[c.id] || 0, accCur(c.id)) > toPEN(b[a] || 0, accCur(a)) ? c.id : a), null); };
  function totalEn(ts) { const c = laFija(); return c ? balances(ts)[c.id] || 0 : 0; }
  // gasto normal de un día: últimos 60 días, sin pagos fijos y sin dejar que un gasto enorme lo infle
  function ritmoDia() {
    const h = diaIni(), por = new Map(); let ini = h;
    for (const m of movs) { if (m.ts < h - 60 * 864e5 || m.ts >= h || !laFija() || m.cuenta !== laFija().id) continue; ini = Math.min(ini, m.ts); if (m.tipo !== "out" || esFijo(m) || m.cat === "Préstamo") continue; const k = diaIni(m.ts); por.set(k, (por.get(k) || 0) + m.monto); }
    const v = [...por.values()].sort((a, b) => a - b); if (!v.length) return 0;
    const tope = v[Math.floor(v.length / 2)] * 3;
    return v.reduce((a, x) => a + Math.min(x, tope), 0) / Math.max(7, Math.round((h - diaIni(ini)) / 864e5));
  }
  function planHoy() {
    const now = new Date(), ym = ymKey(now), h = diaIni(), dl = daysLeft(); let hoyG = 0;
    for (const m of movs) if (m.tipo === "out" && m.ts >= h && m.cuenta === laFija().id && m.cat !== "Préstamo" && !esFijo(m)) hoyG += m.monto;
    let fo = 0, fi = 0; for (const f of fijos) { if (f.cuenta !== laFija().id || f.last === ym || fijoPaid(f, ym)) continue; const v = enFija(f.monto, f.cur || accCur(f.cuenta)); if (f.tipo === "out") fo += v; else fi += v; }
    fo += enFija(window.parent.NIDO.cuotasMes(fijos.map((f) => f.nombre)));   // las cuotas de tus deudas también se apartan
    const tot = totalEn(), queda = tot + hoyG - fo - metas.reduce((a, g) => a + (metaDe(g) === laFija().id ? enFija(g.ahorrado) : 0), 0), conP = presupuesto > 0, quedaP = conP ? enFija(presupuesto - gastoMes()) + hoyG - fo : Infinity;
    const dia = Math.max(0, Math.min(queda, quedaP)) / dl, r = ritmoDia();
    return { tot, hoyG, fo, fi, dl, dia, libre: window.parent.NIDO.tope(dia - hoyG), r, cierre: tot + fi - fo - r * (dl - 1), porP: conP && quedaP <= queda, sin: Math.min(queda, quedaP) <= 0 };
  }
  function caminoHtml(P) {
    const n = new Date(), y = n.getFullYear(), mo = n.getMonth(), N = new Date(y, mo + 1, 0).getDate(), d0 = n.getDate(), v = [totalEn(new Date(y, mo, 1).getTime() - 1)];
    for (let d = 1; d <= N; d++) v.push(d < d0 ? totalEn(new Date(y, mo, d + 1).getTime() - 1) : d === d0 ? P.tot : P.tot + (P.cierre - P.tot) * (d - d0) / Math.max(1, N - d0));
    const a = Math.min(0, ...v), b = Math.max(1, ...v), X = (i) => (i / N) * 320, Y = (x) => 84 - ((x - a) / (b - a || 1)) * 72, pt = (i) => `${X(i).toFixed(1)},${Y(v[i]).toFixed(1)}`;
    const R = []; for (let i = 0; i <= d0; i++) R.push(pt(i)); const F = []; for (let i = d0; i <= N; i++) F.push(pt(i));
    return `<div class="cmn" data-cam="${esc(JSON.stringify({ v: v.map((x) => Math.round(x * 100) / 100), d0 }))}" tabindex="0" role="img" aria-label="Tu dinero este mes: hoy ${esc(fmt(P.tot))}, a fin de mes ${esc(fmt(P.cierre))}">
      <svg viewBox="0 0 320 88" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,88 ${R.join(" ")} ${X(d0).toFixed(1)},88"/><polyline points="${R.join(" ")}"/>${F.length > 1 ? `<polyline class="fut" points="${F.join(" ")}"/>` : ""}</svg>
      <i class="cmn-h" style="left:${(d0 / N * 100).toFixed(1)}%;top:${(Y(P.tot) / 88 * 100).toFixed(1)}%"></i><div class="cmn-t" hidden></div></div><div class="cmn-x"><span>1 ${esc(MESES_S[mo].slice(0, 3))}</span><span>Hoy: ${esc(fmt(P.tot))}</span><span>${N} ${esc(MESES_S[mo].slice(0, 3))}</span></div>`;
  }
  const camMueve = (e) => {
    const c = e.target.closest?.(".cmn"); if (!c) return; const o = JSON.parse(c.dataset.cam), r = c.getBoundingClientRect(), N = o.v.length - 1, i = Math.max(0, Math.min(N, Math.round((e.clientX - r.left) / r.width * N))), t = c.querySelector(".cmn-t");
    t.hidden = false; t.style.left = Math.max(18, Math.min(82, i / N * 100)) + "%"; t.innerHTML = `<b>${o.v[i] < 0 ? "−" : ""}${esc(fmt(Math.abs(o.v[i])))}</b> ${i ? "día " + i : "al empezar"}${i > o.d0 ? ", calculado" : ""}`;
  };
  
  // ---- v89: tarjetas que pierden saldo ----
  // "llena" = lo que había al empezar el mes + lo que entró este mes; cada gasto la va vaciando
  function tarDatos(id, ex) {
    const todo = id === "all", ms = monthStart(), b = balances(), b0 = balances(ms - 1), cur = todo ? "PEN" : accCur(id), ids = todo ? cuentas.map((c) => c.id) : [id];
    const pe = (v, c) => (todo ? toPEN(v, c) : v); let q = 0, ini = 0, en = 0, sa = 0; const by = new Map();
    for (const i of ids) { q += pe(b[i] || 0, accCur(i)); ini += pe(b0[i] || 0, accCur(i)); }
    for (const m of movs) {
      if (m.ts < ms) continue;
      if (m.tipo === "tr") { if (todo) continue; if (m.hacia === id) en += m.montoDest ?? m.monto; if (m.desde === id) { sa += m.monto; by.set("Transferencia", (by.get("Transferencia") || 0) + m.monto); } continue; }
      if (!ids.includes(m.cuenta)) continue; const v = pe(m.monto, accCur(m.cuenta));
      if (m.tipo === "in") en += v; else { sa += v; by.set(m.cat, (by.get(m.cat) || 0) + v); }
    }
    if (ex) { if (ex.tipo === "in") { en += ex.v; q += ex.v; } else { sa += ex.v; q -= ex.v; } }
    const base = Math.max(0, ini) + en; q = Math.round(q * 100) / 100;
    const contra = q < 0; if (contra) return { id, cur, q, en, sa, contra, mas: base > 0.004 ? -q / base : null, p: base > 0.004 ? Math.max(0.02, Math.min(1, -q / base)) : 1, cats: [...by].sort((x, y) => y[1] - x[1]) };
    return { id, cur, q, en, sa, p: base > 0.004 ? Math.max(0, Math.min(1, q / base)) : q > 0 ? 1 : 0, cats: [...by].sort((x, y) => y[1] - x[1]) };
  }
  const tarTonos = new Map();
  function tarTono(id) {
    if (id === "all") return { a: "#f0d899", b: "#c79d50", k: "#1c1504", v: "#16352a" };
    const cc = /efectivo|cash|billetera|bolsillo/i.test(accName(id)) ? "#c9a050" : accColor(id), key = cc + (document.documentElement.dataset.theme || ""); if (tarTonos.has(key)) return tarTonos.get(key);
    const pr = document.createElement("i"); pr.style.cssText = "display:none;color:" + cc; document.body.append(pr); const c = (getComputedStyle(pr).color.match(/[\d.]+/g) || [31, 106, 77]).slice(0, 3).map(Number); pr.remove();
    const mz = (x, y, t) => x.map((v, i) => Math.round(v + (y[i] - v) * t)), lu = (x) => x.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0), ct = (x, y) => { const p = [lu(x), lu(y)].sort((m, n) => n - m); return (p[0] + 0.05) / (p[1] + 0.05); };
    const W = [255, 255, 255], N = [8, 26, 22]; let a = mz(c, W, 0.14), b = mz(c, [0, 0, 0], 0.24), k = W;
    if (lu(c) > 0.3) { k = N; a = mz(c, W, 0.4); b = c; while (ct(b, N) < 5) b = mz(b, W, 0.08); } else while (ct(a, W) < 4.6) { a = mz(a, [0, 0, 0], 0.06); b = mz(b, [0, 0, 0], 0.04); }
    const h = (x) => `rgb(${x.join(",")})`, t = { a: h(a), b: h(b), k: h(k), v: h(mz([9, 12, 11], c, 0.27)) }; tarTonos.set(key, t); return t;
  }
  const TAR_ROJO = { a: "#c04a40", b: "#8a2526", k: "#fff", v: "#2b1313" };
  const tarChip = (m) => `<svg class="c" viewBox="0 0 46 35"><rect x=".7" y=".7" width="44.6" height="33.6" rx="6.5" fill="${m ? "#f4e6bb" : "#ffffff12"}" style="stroke:${m ? "#7c5c1f" : "#ffffff66"}!important" stroke-width="1.2"/><path d="M1 12h13v11H1M45 12H32v11h13M14 1v33M32 1v33M14 17.5h18" fill="none" style="stroke:${m ? "#7c5c1f" : "#ffffff66"}!important" stroke-width="1.2"/></svg>`;
  const tarCara = (m) => `<span class="tc_${m}" aria-hidden="true"><span class="n"></span><svg class="w w2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 2.8 20h18.4zM12 10v4.5M12 17.2v.01"/></svg><svg class="w w1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 9.5a5 5 0 0 1 0 5M9 7a9.5 9.5 0 0 1 0 10M13 4.5a14 14 0 0 1 0 15"/></svg>${tarChip(m)}<span class="e"></span><span class="v"><small></small><span></span></span><span class="d"></span><span class="x"></span></span>`;
  const tarVoltea = (el, si) => { el.classList.toggle("rev", si); el.querySelector(".tar-a").inert = !si; el.querySelector(".tar-f").inert = si; };
  function tarNueva() {
    const el = document.createElement("div"); el.className = "tar";
    el.innerHTML = `<div class="tar-i"><div class="tar-f" role="button" tabindex="0">${tarCara("")}${tarCara(" m")}<span class="tar-b"></span><span class="tar-r"></span></div><div class="tar-a"></div></div>`; tarVoltea(el, false); return el;
  }
  const tarNum = (v) => { const t = num(Math.abs(v)); return (v < 0 ? "−" : "") + t.replace(/\.00$/, ""); };
  function tarPinta(el, D, pre) {
    const nom = D.id === "all" ? "Total" : accName(D.id), f = el.querySelector(".tar-f"), otra = el.dataset.id !== D.id, set = (q, t) => el.querySelectorAll(q).forEach((x) => { if (x.textContent !== t) x.textContent = t; });
    el.dataset.id = D.id; el._D = D;
    const cara = () => { const d = el._D, t = d.contra ? TAR_ROJO : tarTono(d.id); el.classList.toggle("contra", !!d.contra); for (const [k, v] of [["--ta", t.a], ["--tb", t.b], ["--tk", t.k], ["--tv", t.v], ["--cta", tarTono(d.id).a]]) el.style.setProperty(k, v); void f.offsetWidth; f.style.setProperty("--p", (d.p * 100).toFixed(2) + "%"); };
    const pc = D.contra ? (D.mas == null ? "" : D.mas > 9.99 ? "+999%" : "+" + Math.max(1, Math.round(D.mas * 100)) + "%") : D.p > 0 && D.p < 0.01 ? "1%" : Math.round(D.p * 100) + "%", lab = pre ? (D.q < 0 ? "Quedarías en contra" : "Te quedaría") : D.q < 0 ? "Saldo en contra" : "Te queda", mes = MESES_S[new Date().getMonth()];
    set(".n", nom); set(".e", lab); set(".x", pc); set(".d", D.contra ? (pc ? "De más" : "") : mes.charAt(0).toUpperCase() + mes.slice(1)); set(".v small", (D.contra ? "−" : "") + SYM[D.cur]);
    f.classList.toggle("pre", !!pre); el.classList.toggle("alta", !D.contra && D.p > 0.62); el.classList.toggle("honda", D.contra && D.p > 0.74 && D.p < 0.93); el.classList.toggle("corta", !D.contra && D.p > 0.075 && D.p < 0.26); el.classList.toggle("baja", !D.contra && D.p < 0.25); el.classList.toggle("poco", !D.contra && D.p < 0.1);
    // al cruzar el cero: primero se vacía de un lado y recién ahí avanza el otro color
    if (!otra && el.offsetParent && el.classList.contains("contra") !== !!D.contra && !matchMedia("(prefers-reduced-motion: reduce)").matches) { if (!el._cz) { f.style.setProperty("--p", "0%"); el._cz = setTimeout(() => { el._cz = 0; cara(); }, pre ? 260 : 620); } }
    else { clearTimeout(el._cz); el._cz = 0; cara(); } el.style.setProperty("--len", tarNum(D.q).length);
    f.setAttribute("aria-label", `${nom}: ${lab.toLowerCase()} ${fmt(Math.abs(D.q), D.cur)}${pc ? ", " + pc : ""}. ${el.closest(".mz") ? "Toca para abrir la cuenta" : "Toca para ver en qué se fue"}`);
    const w = (v) => set(".v span", tarNum(D.q < 0 ? Math.abs(v) : v)), de = el._q; cancelAnimationFrame(el._raf);
    if (otra || de == null || de === D.q || !el.offsetParent || matchMedia("(prefers-reduced-motion: reduce)").matches) { el._q = D.q; w(D.q); }
    else { const t0 = performance.now(), d = pre ? 320 : 950, paso = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / d)); if (k < 1) { el._q = de + (D.q - de) * (1 - (1 - k) ** 4); w(Math.round(el._q)); el._raf = requestAnimationFrame(paso); } else { el._q = D.q; w(D.q); } }; el._raf = requestAnimationFrame(paso); }
    if (otra) tarVoltea(el, false); else if (!pre && el._f != null && el._f !== D.q) { f.classList.remove("brilla"); void f.offsetWidth; f.classList.add("brilla"); }
    if (!pre) el._f = D.q;
    const L = D.cats.slice(0, D.cats.length > 4 ? 3 : 4); if (D.cats.length > 4) L.push(["Lo demás", D.cats.slice(3).reduce((s, x) => s + x[1], 0)]); const mx = Math.max(1, ...L.map((x) => x[1]));
    const h = `<h4><span>En qué se fue</span></h4>` + (L.length ? L.map(([k, v]) => `<p style="--c:${catTono(k)};--w:${(v / mx * 100).toFixed(0)}%"><span>${esc(k)}</span><span>${esc(tarNum(v))}</span><u></u></p>`).join("") : `<p>Sin gastos este mes</p>`), at = el.querySelector(".tar-a");
    if (el._h !== h) { el._h = h; at.innerHTML = h; }
  }
  const tarToca = (el) => { buzz(6); tarVoltea(el, !el.classList.contains("rev")); };
  // el mazo de Inicio: la tarjeta de adelante se abre, las de atrás pasan adelante
  let mzI = 0, mzN = 0; const mz = document.createElement("section"); mz.className = "mz"; mz.setAttribute("aria-label", "Tus tarjetas");
  mz.innerHTML = `<div class="mz-e"><div class="mz-i"></div></div><div class="mz-p"><div></div><button type="button" data-action="nuevacuenta">${svgI("plus", 1.6)}Cuenta</button></div>`;
  const mzL = mz.querySelector(".mz-i"), mzT = (k) => `translate3d(0,${k * -11.5}cqw,0) scale(${1 - k * 0.055})`, quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function mzPone(sale) {
    const n = mzL.children.length; [...mzL.children].forEach((el, i) => {
      const k = (i - mzI + n) % n, v = Math.min(k, 3), t = mzT(v), f = el.querySelector(".tar-f"); el.dataset.k = k; el.style.zIndex = 10 - v; el.style.opacity = k > 2 ? 0 : 1; el.style.transform = t; el.style.pointerEvents = k > 2 ? "none" : ""; f.tabIndex = k > 2 ? -1 : 0; el.setAttribute("aria-hidden", k > 2);
      if (sale && i === sale.i && !quieto()) el.animate([{ transform: mzT(0), opacity: 1, zIndex: 11 }, { transform: `translate3d(${sale.d * 62}cqw,-4cqw,6cqw) rotateY(${sale.d * -24}deg)`, opacity: 0, zIndex: 11, offset: 0.45 }, { transform: t, opacity: 0, zIndex: 1, offset: 0.5 }, { transform: t, opacity: k > 2 ? 0 : 1, zIndex: 10 - v }], { duration: 620, easing: "cubic-bezier(.35,0,.2,1)" });
    });
    [...mz.querySelector(".mz-p div").children].forEach((b, i) => b.setAttribute("aria-current", String(i === mzI)));
  }
  function mzVa(i, d) { const n = mzL.children.length, de = mzI; i = (i + n) % n; if (i === de) return; mzI = i; buzz(6); mzPone({ i: de, d: d || -1 }); mzS(0, 0); }
  // el brillo corre con el dedo: solo se mueven capas, nada se vuelve a dibujar
  let mzR = 0; const mzS = (x, y) => { cancelAnimationFrame(mzR); mzR = requestAnimationFrame(() => { mzL.style.setProperty("--gx", x.toFixed(3)); mzL.style.setProperty("--gy", y.toFixed(3)); }); };
  let mzD = null, mzM = 0, mzX = 0; const mzE = mz.firstElementChild;
  mzE.addEventListener("pointerdown", (e) => { mzD = { x: e.clientX, y: e.clientY }; mzM = mzX = 0; mzL.classList.add("toca"); });
  mzE.addEventListener("pointermove", (e) => { if (!mzD && e.pointerType !== "mouse") return; const w = mzE.clientWidth, r = mzE.getBoundingClientRect(); if (mzD) { mzM = e.clientX - mzD.x; mzX = Math.max(mzX, Math.hypot(mzM, e.clientY - mzD.y)); mzS(Math.max(-1, Math.min(1, mzM / w * 2)), Math.max(-1, Math.min(1, (e.clientY - mzD.y) / w * 2))); } else mzS((e.clientX - r.left) / w * 1.2 - 0.6, (e.clientY - r.top) / r.height * 1.2 - 0.6); });
  const mzF = (e) => { if (mzD && e.type === "pointerup" && Math.abs(mzM) > 44 && mzL.children.length > 1) mzVa(mzI + (mzM < 0 ? 1 : -1), Math.sign(mzM)); mzD = null; mzL.classList.remove("toca"); mzS(0, 0); };
  for (const t of ["pointerup", "pointercancel", "pointerleave"]) mzE.addEventListener(t, mzF);
  mz.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mzi]"); if (b) return mzVa(+b.dataset.mzi); const el = e.target.closest(".tar"); if (!el || mzX > 10) { mzX = 0; return; }
    if (el.dataset.k !== "0") return mzVa([...mzL.children].indexOf(el)); openChat(el.dataset.id);
  });
  // una línea sobre las tarjetas: todo tu dinero junto
  function totLinea(donde) {
    let l = donde.querySelector(".tot-l"); if (cuentas.length < 2) { if (l) l.remove(); return; }
    if (!l) { l = document.createElement("div"); l.className = "tot-l"; } if (donde.firstChild !== l) donde.prepend(l);
    const t = totalEn(), h = `<span>Tienes en ${esc(laFija().nombre)}</span><b class="${t < 0 ? "mal" : ""}">${esc(fmt(t, accCur(laFija().id)))}</b>`; if (l._h !== h) { l._h = h; l.innerHTML = h; }
  }
  function mazo(donde) {
    if (mz.parentElement !== donde) donde.prepend(mz); const n = cuentas.length;
    while (mzL.children.length > n) mzL.lastChild.remove(); while (mzL.children.length < n) mzL.append(tarNueva());
    if (mzN !== n) { mzN = n; mz.dataset.n = Math.min(3, n); mz.querySelector(".mz-p div").innerHTML = n > 1 ? cuentas.map((c, i) => `<button type="button" data-mzi="${i}" aria-label="Ver tarjeta ${esc(c.nombre)}"></button>`).join("") : ""; const j = cuentas.findIndex((c) => c.id === sel); mzI = j < 0 ? 0 : j; }
    cuentas.forEach((c, i) => tarPinta(mzL.children[i], tarDatos(c.id))); mzPone();
  }
  // la tarjeta del chat, con vista previa mientras escribes
  let tarC = null, tarPreT = 0;
  function tarPrevia() {
    const t = $("entrada").value.trim(); if (!t || flow || !/\d/.test(t) || t.length > 160 || !acc(sel)) return null;
    try {
      const r = interpret(t); if (!r || r.cmd !== "mov" || !(r.monto > 0) || r.future) return null; if (r.when && r.when < monthStart()) return null;
      const id = (r.ids && r.ids[0]) || sel; if (id !== sel) return null; const v = r.cur && r.cur !== accCur(sel) ? convert(r.monto, r.cur, accCur(sel)) : r.monto; return v > 0 ? { tipo: r.tipo, v } : null;
    } catch (e) { return null; }
  }
  function tarChatPinta() {
    const h = $("tarChat"), ok = !!acc(sel); h.hidden = !ok; if (!ok) return; if (!tarC) { tarC = tarNueva(); h.append(tarC); h.addEventListener("click", (e) => { e.stopPropagation(); tarToca(tarC); }); }
    const ex = tarPrevia(), D = tarDatos(sel, ex); tarPinta(tarC, D, !!ex);
    $("tarIe").textContent = tarC.querySelector(".e").textContent; const pc = tarC.querySelector(".x").textContent, mes = MESES_S[new Date().getMonth()]; $("tarIx").textContent = D.contra ? (pc ? pc + " de más" : "") : hasUSD() && !wideMQ.matches ? pc : `${pc} de ${mes}`; $("tarInfo").classList.toggle("mal", !!D.contra);
  }
  $("entrada").addEventListener("input", () => { clearTimeout(tarPreT); tarPreT = setTimeout(tarChatPinta, 110); });
  document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("tar-f")) { e.preventDefault(); e.target.click(); } });
  // ---- registrar en dos toques: monto y categoría ----
  const tk = { t: "out", v: "", cta: "", d: 0 };
  const tkCats = () => { const n = {}, d = Date.now() - 90 * 864e5; for (const m of movs) if (m.tipo === "out" && m.ts > d) n[m.cat] = (n[m.cat] || 0) + 1; return CATS.map((c, i) => ({ ...c, i, k: n[c.n] || 0 })).sort((a, b) => b.k - a.k || a.i - b.i).map((c) => c.n).concat("Otros"); };
  const tkNum = () => Math.round((parseFloat(tk.v) || 0) * 100) / 100;
  const tkHoy = (d) => d === 0 ? "Hoy" : d === 1 ? "Ayer" : new Date(Date.now() - d * 864e5).toLocaleDateString("es-PE", d > 6 ? { day: "numeric", month: "long", year: "numeric" } : { weekday: "long", day: "numeric" }).replace(/^./, (c) => c.toUpperCase());
  const tkMini = (id) => { const d = tarDatos(id), t = d.contra ? TAR_ROJO : tarTono(id); return `<i class="mini${d.contra ? " contra" : ""}" style="--ta:${t.a};--tb:${t.b};--tv:${t.v};--p:${(d.p * 100).toFixed(0)}%"></i>`; };
  function tecladoSheet(tipo) {
    if (!cuentas.length) return regSheet();
    clearTimeout(sheetT); tk.t = tipo || "out"; tk.v = ""; tk.d = 0; tk.cat = ""; tk.ab = ""; tk.va = false;
    let u = ""; try { u = localStorage.getItem("caja-tk") || ""; } catch (e) {}
    tk.cta = vista === "inicio" && !wideMQ.matches && cuentas[mzI] ? cuentas[mzI].id : acc(sel) ? sel : acc(u) ? u : cuentas[0].id;
    $("sheet").dataset.kind = "teclado";
    $("sheetBody").innerHTML = `<div class="tkd"><div class="tkd-seg" role="group" aria-label="Qué registras"><button type="button" data-tkt="out">Gasto</button><button type="button" data-tkt="in">Ingreso</button><button type="button" data-reg="transferir">Transferir</button><button type="button" data-reg="scan">Voucher</button><button type="button" data-tkmas="1">Más</button></div>
      <div class="tkd-m"><output class="tkd-v" id="tkV" aria-live="polite"></output><p class="tkd-h" id="tkH" role="status"></p></div>
      <div class="tkd-r pan"><button type="button" data-tkab="cta"><span>Pagas con</span><b id="tkA"></b></button><button type="button" data-tkab="cat" id="tkC0"><span>Categoría</span><b id="tkC"></b></button><button type="button" data-tkab="dia"><span>Fecha</span><b id="tkF"></b></button><label><span>Detalle</span><input id="tkN" maxlength="80" autocomplete="off" placeholder="Opcional" enterkeyhint="done"></label></div>
      <div class="tkd-z"><div class="tkd-p" id="tkP">${["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "x"].map((k) => `<button type="button" data-tkk="${k}"${k === "x" ? ' aria-label="Borrar"' : k === "." ? ' aria-label="Punto decimal"' : ""}>${k === "x" ? '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8.500 5.500H21v13H8.500L3 12zM12 9.500l5 5M17 9.500l-5 5"/></svg>' : k}</button>`).join("")}</div>
      <div class="tkd-l" id="tkL" hidden></div></div>
      <button class="oro" type="button" id="tkOk"></button></div>`;
    $("sheet").hidden = false; $("scrim").hidden = false; tkPinta();
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
  }
  function tkPinta() {
    const cur = accCur(tk.cta), [a, b] = (tk.v || "0").split("."), M = tkNum(), n = M > 0, q = $("sheetBody"), out = tk.t === "out", ent = Number(a || 0).toLocaleString("en-US");
    $("sheetTitle").textContent = out ? "Nuevo gasto" : "Nuevo ingreso";
    $("tkV").innerHTML = `<small>${SYM[cur]}</small>${ent}${b != null ? `<u>.${b}</u>` : ""}`; $("tkV").classList.toggle("on", n); $("tkV").style.setProperty("--n", Math.max(3, ent.length + (b != null ? 1.4 : 0)));
    q.querySelectorAll("[data-tkt]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.tkt === tk.t));
    const D = tarDatos(tk.cta, n ? { tipo: tk.t, v: M } : null); $("tkH").className = "tkd-h" + (D.contra && n ? " mal" : "");
    $("tkH").innerHTML = `${n ? (D.contra ? "Quedarías en contra por" : "Te quedarían") : (D.contra ? "Estás en contra por" : "Tienes")} <b>${esc(fmt(Math.abs(D.q), cur))}</b>`;
    q.querySelector('[data-tkab="cta"] span').textContent = out ? "Pagas con" : "Entra a"; $("tkA").innerHTML = tkMini(tk.cta) + `<em>${esc(accName(tk.cta))}</em>`;
    $("tkC0").hidden = !out; $("tkC").innerHTML = tk.cat ? catIco(tk.cat) + `<em>${esc(tk.cat)}</em>` : `<em class="fal">Elegir</em>`; $("tkF").textContent = tkHoy(tk.d);
    q.querySelectorAll("[data-tkab]").forEach((x) => x.setAttribute("aria-expanded", String(tk.ab === x.dataset.tkab)));
    const L = $("tkL"); L.hidden = !tk.ab; $("tkP").inert = !!tk.ab; L.className = "tkd-l " + tk.ab;
    if (tk.ab === "cta") L.innerHTML = cuentas.map((c) => `<button type="button" data-tkc="${esc(c.id)}" aria-pressed="${c.id === tk.cta}">${tkMini(c.id)}<span>${esc(c.nombre)}</span><b>${esc(fmt(balances()[c.id] || 0, c.moneda))}</b></button>`).join("");
    else if (tk.ab === "cat") L.innerHTML = tkCats().map((c) => `<button type="button" data-tks="${esc(c)}" aria-pressed="${c === tk.cat}">${catIco(c)}<span>${esc(c)}</span></button>`).join("");
    else if (tk.ab === "dia") L.innerHTML = [0, 1, 2, 3, 4, 5, 6].map((d) => `<button type="button" data-tkd="${d}" aria-pressed="${d === tk.d}"><span>${esc(tkHoy(d))}</span></button>`).join("") + `<label class="tk-otra"><span>${tk.d > 6 ? esc(tkHoy(tk.d)) : "Otra fecha"}</span><input type="date" id="tkOtra" max="${ymdOf(Date.now())}" value="${ymdOf(Date.now() - tk.d * 864e5)}" aria-label="Otra fecha"></label>`;
    $("tkOk").textContent = tk.ab === "cat" && tk.va ? "Elige en qué fue" : out ? "Guardar gasto" : "Guardar ingreso"; $("tkOk").classList.toggle("off", !n || (tk.ab === "cat" && tk.va));
  }
  function tkGuardar() { if (tk.t === "out" && !tk.cat && tkNum() > 0) { tk.ab = "cat"; tk.va = true; buzz(6); return tkPinta(); } return tkGuarda(tk.t === "in" ? "Ingreso" : tk.cat); }
  function tkTecla(k) {
    if (k === "x") tk.v = tk.v.slice(0, -1);
    else if (k === ".") { if (!tk.v.includes(".")) tk.v = (tk.v || "0") + "."; }
    else if (/^\d$/.test(k)) { const [a, b] = tk.v.split("."); if (b != null ? b.length < 2 : (a || "").length < 7) tk.v = tk.v === "0" ? k : tk.v + k; }
    buzz(5); tkPinta();
  }
  $("sheetBody").addEventListener("change", (e) => {
    if (e.target.id !== "tkOtra" || !e.target.value) return;
    const [y, m, d] = e.target.value.split("-").map(Number), h = new Date(), n = Math.round((new Date(h.getFullYear(), h.getMonth(), h.getDate()) - new Date(y, m - 1, d)) / 864e5);
    if (!(n >= 0) || y < 2000) { toast("Elige una fecha de hoy para atrás"); return; }
    tk.d = n; tk.ab = ""; tkPinta();
  });
  let tkBusy = false;
  async function tkGuarda(cat) {
    const monto = tkNum(), id = tk.cta, tipo = tk.t; if (tkBusy) return;
    if (!(monto > 0)) { $("tkV").classList.remove("no"); void $("tkV").offsetWidth; $("tkV").classList.add("no"); $("tkH").textContent = "Primero escribe el monto"; tk.ab = ""; $("tkL").hidden = true; $("tkP").inert = false; return; }
    if (!store || !acc(id)) return; tkBusy = true;
    try {
      const desc = $("tkN").value.trim() || (tipo === "in" ? "Ingreso" : cat), ts = Date.now() - tk.d * 864e5,  bp = budgetPct(), c = tipo === "in" ? "Ingreso" : cat;
      const nid = await store.add({ ts, tipo, monto, orig: null, desc, cat: c, texto: `${desc} ${monto}`, cuenta: id });
      try { localStorage.setItem("caja-tk", id); } catch (e) {}
      closeSheet(); buzz(15); coin(tipo === "in" ? "drop" : "pop"); markFresh(ts);
      if (nid) { toast(`${tipo === "in" ? "Ingreso" : `${catEmoji(c)} ${c}`}: ${fmt(monto, accCur(id))} en ${accName(id)}` + (tipo === "out" ? budgetNote(bp) : ""), async () => { await store.remove(nid); }); setTimeout(() => afterMovCheck(nid, id, tipo, monto, desc, ts), 400); }
    } finally { tkBusy = false; }
  }
  $("sheetBody").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.tkk) return tkTecla(d.tkk); if (d.tkt) { tk.t = d.tkt; return tkPinta(); } if (d.tkc) { tk.cta = d.tkc; tk.ab = ""; return tkPinta(); } if (d.tkd) { tk.d = +d.tkd; tk.ab = ""; return tkPinta(); } if (d.tkab) { tk.ab = tk.ab === d.tkab ? "" : d.tkab; tk.va = false; return tkPinta(); }
    if (d.tks) { tk.cat = d.tks; tk.ab = ""; if (tk.va) { tk.va = false; return tkGuarda(tk.cat); } return tkPinta(); } if (b.id === "tkOk") return tkGuardar();
    if (d.tkmas) { $("sheet").dataset.kind = ""; return regSheet(); }
    if (d.exm) { ex.k = d.exm; ex.cat = ""; ex.dia = 0; return exPinta(); } if (d.exd) { ex.dia = +d.exd === ex.dia ? 0 : +d.exd; return exPinta(); } if (d.exc != null) { ex.cat = ex.cat === d.exc ? "" : d.exc; return exPinta(); } if (d.exa != null) { ex.cta = d.exa; ex.cat = ""; ex.dia = 0; return exPinta(); }
  });
  document.addEventListener("keydown", (e) => {
    if ($("sheet").hidden || $("sheet").dataset.kind !== "teclado" || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || "")) return;
    if (/^\d$/.test(e.key) || e.key === "." || e.key === ",") { e.preventDefault(); document.activeElement?.blur?.(); tkTecla(e.key === "," ? "." : e.key); } else if (e.key === "Backspace") { e.preventDefault(); tkTecla("x"); } else if (e.key === "Enter" && !/BUTTON/.test(document.activeElement?.tagName || "")) { e.preventDefault(); tkGuardar(); }
  });
  // ---- estadísticas que se exploran tocando ----
  const ex = { k: "", cat: "", dia: 0, cta: "" };
  function explorarSheet(cat, k) {
    clearTimeout(sheetT); ex.k = k || ymKey(new Date()); ex.cat = cat || ""; ex.dia = 0; ex.cta = "";
    $("sheetTitle").textContent = "Estadísticas"; $("sheet").dataset.kind = "explorar"; exPinta(); $("sheetBody").scrollTop = 0;
    $("sheet").hidden = false; $("scrim").hidden = false; requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
  }
  function exPinta() {
    const [y, mm] = ex.k.split("-").map(Number), N = new Date(y, mm, 0).getDate(), n = new Date(), hoyK = ymKey(n), cap1 = (s) => s.replace(/^./, (c) => c.toUpperCase());
    const base = movs.filter((m) => m.tipo !== "tr" && acc(m.cuenta) && (!ex.cta || m.cuenta === ex.cta)), val = (m) => toPEN(m.monto, accCur(m.cuenta));
    const seis = Array.from({ length: 6 }, (_, i) => { const d = new Date(n.getFullYear(), n.getMonth() - 5 + i, 1); return { k: ymKey(d), l: MESES_S[d.getMonth()].slice(0, 3), in: 0, out: 0 }; }), by = new Map(seis.map((x) => [x.k, x])), pk = ymKey(new Date(y, mm - 2, 1));
    const dias = Array(N + 1).fill(0), cats = {}, ant = {}; let ing = 0, gas = 0;
    for (const m of base) { const k = ymKey(new Date(m.ts)), v = val(m), s = by.get(k); if (s && (!ex.cat || m.cat === ex.cat || m.tipo === "in")) s[m.tipo] += v;
      if (k === pk && m.tipo === "out") ant[m.cat] = (ant[m.cat] || 0) + v; if (k !== ex.k) continue; if (m.tipo === "in") { ing += v; continue; } gas += v; cats[m.cat] = (cats[m.cat] || 0) + v; if (!ex.cat || m.cat === ex.cat) dias[new Date(m.ts).getDate()] += v; }
    const C = Object.entries(cats).sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...seis.flatMap((x) => ex.cat ? [x.out] : [x.in, x.out])), md = Math.max(1, ...dias), sum = ex.dia ? dias[ex.dia] : ex.cat ? cats[ex.cat] || 0 : gas;
    const r = 52, c = 2 * Math.PI * r; let off = 0; const col = (k) => `var(--r${Math.min(6, 1 + Math.max(0, C.findIndex((x) => x[0] === k)))})`;
    const segs = C.map(([k, v]) => { const L = v / gas * c, s = `<circle class="${ex.cat && ex.cat !== k ? "ap" : ""}" data-exs="${esc(k)}" cx="70" cy="70" r="${r}" fill="none" style="stroke:${col(k)}" stroke-width="${ex.cat === k ? 13 : 9}" stroke-dasharray="${Math.max(1, L - 2).toFixed(1)} ${(c - Math.max(1, L - 2)).toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}"/>`; off += L; return s; }).join("");
    const L = base.filter((m) => ymKey(new Date(m.ts)) === ex.k && (!ex.cat || m.cat === ex.cat) && (!ex.dia || new Date(m.ts).getDate() === ex.dia) && (ex.cat || ex.dia ? m.tipo === "out" : m.tipo === "out")).sort((a, b) => ex.dia ? b.ts - a.ts : b.monto - a.monto);
    const d0 = ex.cat && ant[ex.cat] ? Math.round((cats[ex.cat] || 0) / ant[ex.cat] * 100 - 100) : null;
    $("sheetBody").innerHTML = `<div class="ex">${cuentas.length > 1 ? `<div class="tkd-ctas"><button type="button" data-exa="" aria-pressed="${!ex.cta}">Todas</button>${cuentas.map((a) => `<button type="button" data-exa="${esc(a.id)}" aria-pressed="${ex.cta === a.id}" style="--cc:${accColor(a.id)}">${esc(a.nombre)}</button>`).join("")}</div>` : ""}
      <div class="ex-m">${seis.map((x) => `<button type="button" data-exm="${x.k}" aria-pressed="${x.k === ex.k}" aria-label="${esc(x.l)}: ${ex.cat ? "" : `entró ${esc(fmt(x.in))}, `}salió ${esc(fmt(x.out))}"><span>${ex.cat ? "" : `<i class="in" style="height:${(x.in / mx * 100).toFixed(1)}%"></i>`}<i class="out" style="height:${(x.out / mx * 100).toFixed(1)}%"></i></span><small>${esc(x.l)}</small></button>`).join("")}</div>
      <div class="ex-c"><div class="ex-d">${gas ? `<svg viewBox="0 0 140 140" aria-hidden="true"><g transform="rotate(-90 70 70)">${segs}</g></svg>` : ""}<div><small>${ex.dia ? `${ex.dia} de ${esc(MESES_S[mm - 1])}` : ex.cat ? esc(ex.cat) : esc(cap1(MESES_S[mm - 1]))}</small><b>${esc(fmt(sum))}</b></div></div>
        <p class="ex-r">${ex.cat ? `${Math.round((cats[ex.cat] || 0) / (gas || 1) * 100)}% de tus gastos del mes.${d0 == null ? "" : ` ${d0 ? `${d0 > 0 ? "Subió" : "Bajó"} ${Math.abs(d0)}% frente ${ex.k === hoyK ? "a todo el mes pasado" : "al mes anterior"}` : "Igual que el mes anterior"}.`}` : `Entró ${esc(fmt(ing))}, salió ${esc(fmt(gas))}. ${ing >= gas ? "Te quedaron" : "Te faltaron"} <b>${esc(fmt(Math.abs(ing - gas)))}</b>.`}</p></div>
      ${C.length ? `<div class="ex-cs">${C.map(([k, v]) => `<button type="button" data-exc="${esc(k)}" aria-pressed="${ex.cat === k}" style="--cc:${col(k)}"><i></i>${esc(k)}<b>${esc(num(v))}</b></button>`).join("")}</div>
      <h4 class="sheet-h4">Día por día</h4><div class="ex-dd" style="--n:${N}">${dias.slice(1).map((v, i) => `<button type="button" data-exd="${i + 1}" aria-pressed="${ex.dia === i + 1}" ${v ? "" : "disabled"} aria-label="Día ${i + 1}: ${esc(fmt(v))}"><i style="height:${(v / md * 100).toFixed(1)}%"></i></button>`).join("")}</div><div class="cmn-x"><span>1</span><span>Toca una barra</span><span>${N}</span></div>
      <h4 class="sheet-h4">${ex.dia ? "Lo que gastaste ese día" : ex.cat ? "Gastos en " + esc(ex.cat) : "Los gastos más grandes"}</h4><div class="mv-g">${L.slice(0, ex.cat || ex.dia ? 40 : 6).map(mvRow).join("")}</div>` : `<p class="sheet-note">No hay gastos en este mes.</p>`}
      ${acc(ex.cta || sel) ? `<button class="opt block" type="button" data-exv="${esc(ex.cta || sel)}">Informe completo de ${esc(accName(ex.cta || sel))}</button>` : ""}</div>`;
  }
  $("sheetBody").addEventListener("click", (e) => { const s = e.target.closest?.("[data-exs]"); if (s) { ex.cat = ex.cat === s.dataset.exs ? "" : s.dataset.exs; exPinta(); return; } const v = e.target.closest?.("[data-exv]"); if (v) { const o = sel; sel = v.dataset.exv; try { statsSheet(); } finally { sel = o; } } });
  function renderHome() {
    const el = $("home");
    if (!cuentas.length) {
      el.innerHTML = `<div class="h-card wide mv-empty"><span class="big-e">👋</span><b>Bienvenido a CAJA</b><p class="h-sub">Crea tu primera cuenta (Yape, BCP, Efectivo…) y empieza a registrar.</p><button class="opt primary" type="button" data-action="nuevacuenta">Empezar de cero</button><button class="opt" type="button" data-action="sincronizar">Ya tengo cuenta: traer mis datos</button></div>` + ($("sync").classList.contains("local") ? "" : syncLine());
      return;
    }
    const now = new Date();
    const quick = `<div class="ac4">${[["scan", "Voucher", 'data-reg="scan"'], ["gasto", "Gasto", 'data-tk="out"'], ["ingreso", "Ingreso", 'data-tk="in"'], ["transferir", "Transferir", 'data-reg="transferir"']].map(([k, t, a]) => `<button type="button" ${a}>${svgI(k, 1.4)}${t}</button>`).join("")}</div>`;
    // pagos fijos: los que tocan (vencidos o en los próximos 7 días)
    const ym = ymKey(now), last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const fx = fijos.filter((f) => acc(f.cuenta) && f.last !== ym && !fijoPaid(f, ym)).map((f) => ({ f, d: Math.min(f.dia, last) })).filter((x) => x.d - now.getDate() <= 7).sort((a, b) => a.d - b.d);
    const fij = fx.length ? `<div class="h-card"><div class="h-head"><h3>Pagos fijos</h3><button class="h-link" type="button" data-action="fijos">Ver todos</button></div>${fx.map(({ f, d }) => {
      const due = d <= now.getDate(), cur = f.cur || accCur(f.cuenta);
      return `<div class="h-fijo${due ? " due" : ""}"><span class="d"><b>${d}</b><small>${esc(MESES_S[now.getMonth()].slice(0, 3))}</small></span><span class="t"><b>${esc(f.nombre)}</b><small>${due ? (d === now.getDate() ? "Toca hoy" : "Ya tocaba") : d - now.getDate() === 1 ? "Mañana" : `En ${d - now.getDate()} días`} · ${esc(fmt(f.monto, cur))} · ${esc(accName(f.cuenta))}</small></span><button class="go" type="button" data-fijook="${esc(f.id)}">${f.tipo === "out" ? "Pagado" : "Recibido"}</button></div>`;
    }).join("")}</div>` : "";
    const rec = movs.slice().sort((a, b) => b.ts - a.ts).slice(0, 6);
    const ult = rec.length ? `<div class="fil-h"><h3>Últimos movimientos</h3><button type="button" data-vista="movs">Ver todos</button></div><div class="mv-g">${rec.map(mvRow).join("")}</div>` : `<p class="fil-0">Aún no registras nada. Toca <b>+</b> para empezar.</p>`;
    if (!$("hResto")) el.innerHTML = `<div id="hTar"></div><div id="hResto"></div>`;
    mazo($("hTar")); totLinea($("hTar"));
    const av = porVer && acc(porVer) ? `<button class="avi" type="button" data-chat="${esc(porVer)}">${svgI("chat", 1.5)}<span>Tienes un aviso en ${esc(accName(porVer))}</span>${FLE}</button>` : "";
    $("hResto").innerHTML = `<div class="hr-a"><div class="pan">${puedesHtml()}${quick}</div>${avisaHtml()}${mesHtml()}${av}${protectHtml()}${avisosHtml()}${fij}</div><div class="hr-b"><div class="pan">${ult}</div></div>${syncLine()}`;
  }
  // ---- Vouchers: todas tus fotos de pagos en un solo lugar ----
  const vou = { cta: "", n: 24 };
  function renderVou() {
    const el = $("vouView"), T = movs.filter((m) => m.foto).sort((a, b) => b.ts - a.ts), con = cuentas.filter((c) => T.some((m) => touches(m, c.id)));
    if (vou.cta && !con.some((c) => c.id === vou.cta)) vou.cta = "";
    const L = T.filter((m) => !vou.cta || touches(m, vou.cta)), S = L.slice(0, vou.n), G = []; for (const m of S) { const k = ymKey(new Date(m.ts)), g = G[G.length - 1]; if (g && g.k === k) g.l.push(m); else G.push({ k, l: [m] }); }
    const nom = (k) => { const [y, m] = k.split("-").map(Number); return MESES_S[m - 1].replace(/^./, (c) => c.toUpperCase()) + (y !== new Date().getFullYear() ? " " + y : ""); }, cuantos = (k) => { const n = L.filter((m) => ymKey(new Date(m.ts)) === k).length; return `${n} voucher${n === 1 ? "" : "s"}`; };
    const tarj = (m) => { const tr = m.tipo === "tr", id = tr ? m.desde : m.cuenta, t = tarTono(id), u = fotoUrls.get(m.foto + "|thumb"); return `<button class="vch" type="button" data-mvd="${esc(m.id)}" style="--ta:${t.a};--tk:${t.k}"><span class="vch-c">${esc(accName(id))}</span><span class="vch-f">${svgI("voucher", 1.3)}<img alt="" loading="lazy" ${u ? `src="${esc(u)}"` : `data-fimg="${esc(m.foto)}"`}></span><b class="${m.tipo}">${m.tipo === "in" ? "+" : ""}${esc(fmt(m.monto, accCur(id)))}</b><small>${esc(tr ? "A " + accName(m.hacia) : m.desc || m.cat)}, ${new Date(m.ts).getDate()} ${esc(MESES_S[new Date(m.ts).getMonth()].slice(0, 3))}</small></button>`; };
    el.innerHTML = `<div class="vou-b"><button type="button" class="vou-s" data-vsube="1">${svgI("scan", 1.6)}<span><b>Subir un voucher</b><small>Leo el monto, la persona y la operación</small></span>${FLE}</button><button type="button" class="vou-cam" data-reg="scan" aria-label="Tomar foto a un voucher">${svgI("camera", 1.6)}</button></div>
      ${con.length > 1 ? `<div class="mv-chips vou-f" role="group" aria-label="Cuenta">${[["", "Todos"], ...con.map((c) => [c.id, c.nombre])].map(([k, n]) => `<button type="button" data-vcta="${esc(k)}" aria-pressed="${vou.cta === k}">${esc(n)}</button>`).join("")}</div>` : ""}
      ${T.length ? G.map((g) => `<div class="dia-h"><h3>${esc(nom(g.k))}</h3><span>${cuantos(g.k)}</span></div><div class="vou-g">${g.l.map(tarj).join("")}</div>`).join("") + (L.length > S.length ? `<button class="ver-t" type="button" data-vmas="1">Ver más vouchers</button>` : "") : `<div class="mv-empty"><span class="mv-ei">${svgI("voucher", 1.5)}</span><b>Aquí se guardan tus vouchers</b><span class="h-sub">Sube una captura de Yape, Plin o tu banco con el botón de arriba.</span></div>`}`;
    hydrateFotos(el);
  }
  $("vouView").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset; if (d.vsube) return pickVouchers(); if (d.vcta != null) { vou.cta = d.vcta; vou.n = 24; buzz(5); return renderVou(); } if (d.vmas) { vou.n += 24; renderVou(); } });
  // el mes de un vistazo: lo que entró, lo que salió y el gasto de los últimos 7 días
  function mesHtml() {
    if (!movs.length) return "";
    const now = new Date(), ms = monthStart(); let ing = 0, gas = 0;
    const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), dias = Array.from({ length: 7 }, (_, i) => ({ d: new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() - 6 + i), v: 0 }));
    for (const m of movs) {
      if (m.tipo === "tr" || m.cat === "Préstamo" || !acc(m.cuenta)) continue;
      const v = toPEN(m.monto, accCur(m.cuenta));
      if (m.ts >= ms) { if (m.tipo === "in") ing += v; else gas += v; }
      if (m.tipo === "out") { const k = new Date(m.ts).toDateString(), x = dias.find((y) => y.d.toDateString() === k); if (x) x.v += v; }
    }
    const mx = Math.max(1, ...dias.map((x) => x.v)), sem = dias.reduce((s, x) => s + x.v, 0), tot = ing + gas;
    return `<section class="pan mesc"><div class="fil-h"><h3>${esc(cap(MESES_S[now.getMonth()]))}</h3><button type="button" data-vista="ana">Ver análisis</button></div>
      <div class="mesc-t"><div><span><i class="in"></i>Entró</span><b class="mn">${esc(fmt(ing))}</b></div><div><span><i></i>Salió</span><b class="mn">${esc(fmt(gas))}</b></div></div>
      ${tot > 0 ? `<div class="mesc-l" aria-hidden="true"><i class="in" style="flex:${ing.toFixed(2)}"></i><i style="flex:${gas.toFixed(2)}"></i></div>` : ""}
      <div class="mesc-d" role="img" aria-label="Gasto de los últimos 7 días">${dias.map((x, i) => `<div class="${i === 6 ? "hoy" : ""}"><span><i style="height:${x.v ? Math.max(8, x.v / mx * 100).toFixed(1) : 0}%"></i></span><small>${i === 6 ? "Hoy" : "DLMMJVS"[x.d.getDay()]}</small></div>`).join("")}</div>
      <p class="mesc-p">Gastaste <b class="mn">${esc(fmt(sem))}</b> en 7 días</p></section>`;
  }
  const FLE = '<svg class="fle" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
  const plata = (v, cur = "PEN", cent = true) => { const [a, b] = num(Math.abs(v)).split("."); return `<span class="gr"><i>${v < 0 ? "−" : ""}${SYM[cur]}</i>${a}${cent && b ? `<u>.${b}</u>` : ""}</span>`; };
  let pueAb = false;
  function puedesHtml() {
    const P = planHoy(), pas = P.libre < 0;
    const por = P.sin ? (P.porP ? "Tu presupuesto del mes ya está usado." : P.fo > 0 ? `Lo que tienes ya está apartado para ${esc(fmt(P.fo))} de pagos fijos.` : "No queda dinero en tus cuentas.")
      : `${P.porP ? "Según tu presupuesto" : "Repartiendo lo que tienes"} en ${P.dl} día${P.dl === 1 ? "" : "s"}${P.fo > 0 ? `, con ${esc(fmt(P.fo))} apartados para pagos fijos` : ""}.`;
    return `<section class="pue${pas || P.sin ? " mal" : ""}"><button type="button" data-pue="1" aria-expanded="${pueAb}"><span>${pas && !P.sin ? "Hoy te pasaste por" : "Hoy puedes gastar"}</span>${plata(P.sin ? 0 : Math.abs(P.libre))}</button><div class="pue-l" aria-hidden="true"><i style="width:${((P.sin ? 1 : P.dia > 0 ? Math.min(1, P.hoyG / P.dia) : 0) * 100).toFixed(1)}%"></i></div>
      <div class="pue-d"${pueAb ? "" : " hidden"}><p>${P.hoyG > 0 ? `Hoy gastaste ${esc(fmt(P.hoyG))}. ` : "Hoy no has gastado nada. "}${por}</p>${presupuesto > 0 ? "" : `<button type="button" data-budget="1">Ponerme un límite al mes</button>`}</div></section>`;
  }
  $("home").addEventListener("click", (e) => { if (e.target.closest("[data-pue]")) { pueAb = !pueAb; renderHome(); } });
  // ---- Análisis: el mes en un anillo ----
  const ana = { k: "" };
  function renderAna() {
    const el = $("anaView"), n = new Date(), hoyK = ymKey(n), cap1 = (t) => t.replace(/^./, (c) => c.toUpperCase());
    if (!cuentas.length || !movs.length) { el.innerHTML = `<div class="mv-empty"><span class="mv-ei">${svgI("barras", 1.5)}</span><b>Aquí verás en qué se va tu dinero</b><span class="h-sub">Registra tu primer gasto con el botón +.</span></div>`; return; }
    const meses = [...new Set([hoyK, ...movs.map((m) => ymKey(new Date(m.ts)))])].sort().reverse(); if (!meses.includes(ana.k)) ana.k = hoyK;
    const [y, mm] = ana.k.split("-").map(Number), esHoy = ana.k === hoyK, pd = new Date(y, mm - 2, 1), pk = ymKey(pd), corte = esHoy ? n.getDate() : 31, nom = (k) => { const [a, b] = k.split("-").map(Number); return cap1(MESES_S[b - 1]) + (a !== n.getFullYear() ? " " + a : ""); };
    const seis = Array.from({ length: 6 }, (_, i) => { const d = new Date(n.getFullYear(), n.getMonth() - 5 + i, 1); return { k: ymKey(d), l: MESES_S[d.getMonth()].slice(0, 3), in: 0, out: 0 }; }), bm = new Map(seis.map((x) => [x.k, x]));
    let gas = 0, ing = 0, ant = 0, hayA = false; const by = new Map();
    for (const m of movs) { if (m.tipo === "tr" || !acc(m.cuenta)) continue; const d = new Date(m.ts), k = ymKey(d), v = toPEN(m.monto, accCur(m.cuenta)), s6 = bm.get(k); if (s6) s6[m.tipo] += v;
      if (k === pk && m.tipo === "out") { hayA = true; if (d.getDate() <= corte) ant += v; } if (k !== ana.k) continue; if (m.tipo === "in") ing += v; else { gas += v; by.set(m.cat, (by.get(m.cat) || 0) + v); } }
    const C = [...by].sort((a, b) => b[1] - a[1]), top = C.slice(0, C.length > 6 ? 5 : 6), otros = C.slice(top.length).reduce((a, x) => a + x[1], 0), seg = otros ? [...top, ["", otros]] : top, r = 118, c = 2 * Math.PI * r, hue = seg.length > 1 ? 17 : 0; let off = 0;
    const arcs = seg.map(([, v], i) => { const L = v / gas * c, w = Math.max(0.1, L - hue), h = `<circle cx="130" cy="130" r="${r}" style="--c:var(--r${i + 1})" stroke-dasharray="${w.toFixed(1)} ${(c - w).toFixed(1)}" stroke-dashoffset="${(-off - hue / 2).toFixed(1)}"/>`; off += L; return h; }).join("");
    const df = Math.round(gas - ant), cmp = !hayA || !gas ? "" : df === 0 ? "Igual" : `${Math.abs(df).toLocaleString("en-US")} ${df < 0 ? "menos" : "más"}`;
    const P = esHoy ? planHoy() : null, mx = Math.max(1, ...seis.map((x) => Math.max(x.in, x.out)));
    const top0 = el.scrollTop;
    el.innerHTML = `<label class="ana-m"><select id="anaK" aria-label="Mes">${meses.map((k) => `<option value="${k}"${k === ana.k ? " selected" : ""}>${esc(nom(k))}</option>`).join("")}</select><b>${esc(nom(ana.k))}</b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></label>
      <div class="ana-g"><div class="ana-a pan"><div class="ani"><svg viewBox="0 0 260 260" aria-hidden="true"><circle cx="130" cy="130" r="${r}" class="fon"/><g transform="rotate(-90 130 130)">${arcs}</g></svg><div><span>Gastaste</span><strong style="--n:${Math.max(5, num(gas).length - 3)}">${plata(Math.round(gas), "PEN", false)}</strong>${cmp ? `<em class="${df > 0 ? "sube" : ""}">${cmp}<br>que ${esHoy ? `al ${n.getDate()} de` : "en"} ${esc(MESES_S[pd.getMonth()])}</em>` : ""}</div></div>
      <div class="ana-t"><div><span>Entró</span><b>${esc(fmt(ing))}</b></div><div><span>${ing >= gas ? "Te quedó" : "Te faltó"}</span><b class="${ing >= gas ? "in" : "mal"}">${esc(fmt(Math.abs(ing - gas)))}</b></div></div></div>
      <div class="ana-b">${C.length ? `<div class="ana-c pan">${C.map(([k, v], i) => `<button type="button" data-exk="${esc(k)}"><i style="--c:var(--r${i >= top.length ? 6 : i + 1})"></i><span>${esc(k)}<small>${Math.max(1, Math.round(v / gas * 100))}% del mes</small></span><b>${esc(tarNum(v))}</b></button>`).join("")}</div>` : `<p class="fil-0 pan">No hay gastos en este mes.</p>`}
      ${P ? `<section class="pan"><h3>A fin de mes</h3><div class="ana-f"><span>Tendrás cerca de</span>${`<span class="${P.cierre < 0 ? "mal" : ""}">${plata(Math.round(P.cierre), "PEN", false)}</span>`}</div><p class="ana-p">${P.r > 0 ? `Si sigues gastando unos ${esc(fmt(Math.round(P.r)))} al día.` : "Cuando registres más gastos, afino el cálculo."}${P.fi > 0 ? ` Cuento ${esc(fmt(P.fi))} por entrar.` : ""}</p>${caminoHtml(P)}</section>` : ""}
      ${P ? (presupuesto > 0 ? (() => { const g = gastoMes(), p = g / presupuesto; return `<section class="pan"><h3>Presupuesto<button type="button" data-budget="1">Cambiar</button></h3><div class="ana-u${p >= 1 ? " mal" : ""}"><i style="width:${Math.min(100, Math.max(1, p * 100)).toFixed(1)}%"></i></div><p class="ana-p">${p >= 1 ? `Te pasaste por <b>${esc(fmt(g - presupuesto))}</b>` : `Te quedan <b>${esc(fmt(presupuesto - g))}</b>`} de ${esc(fmt(presupuesto))}.</p></section>`; })() : `<section class="pan"><h3>Presupuesto<button type="button" data-budget="1">Poner un límite</button></h3><p class="ana-p">Te aviso cuando llegues al 80% y si te pasas.</p></section>`) : ""}
      <section class="pan"><h3>Últimos seis meses</h3><div class="ana-s">${seis.map((x) => `<button type="button" data-ank="${x.k}" aria-pressed="${x.k === ana.k}" ${meses.includes(x.k) ? "" : "disabled"} aria-label="${esc(nom(x.k))}: entró ${esc(fmt(x.in))}, salió ${esc(fmt(x.out))}"><span><i class="in" style="height:${(x.in / mx * 100).toFixed(1)}%"></i><i style="height:${(x.out / mx * 100).toFixed(1)}%"></i></span><small>${esc(x.l)}</small></button>`).join("")}</div><p class="ana-p ley"><i class="in"></i>Entró<i></i>Salió</p></section>
      <button class="ana-x" type="button" data-exk="">Explorar día por día${FLE}</button></div></div>`;
    el.scrollTop = top0;
  }
  $("anaView").addEventListener("change", (e) => { if (e.target.id === "anaK") { ana.k = e.target.value; renderAna(); } });
  $("anaView").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.ank) { ana.k = b.dataset.ank; buzz(6); $("anaView").scrollTop = 0; renderAna(); $("anaView").scrollTop = 0; } else if (b.dataset.exk != null) explorarSheet(b.dataset.exk, ana.k); });
  for (const t of ["pointermove", "pointerdown"]) $("anaView").addEventListener(t, camMueve);
  $("anaView").addEventListener("pointerout", (e) => { const c = e.target.closest?.(".cmn"); if (c && !c.contains(e.relatedTarget)) c.querySelector(".cmn-t").hidden = true; });
  // ---- Movimientos ----
  const mvF = { q: "", mes: "", cta: "", cat: "", tipo: "" };
  let mvLimit = 120, mvSig = "";
  function mvRow(m, conDia) {
    const isTr = m.tipo === "tr", id = isTr ? m.desde : m.cuenta, cur = accCur(id);
    const title = isTr ? `${accName(m.desde)} → ${accName(m.hacia)}` : (m.desc || m.texto);
    const dh = Math.round((diaIni() - diaIni(m.ts)) / 864e5), sub = `${isTr ? "Transferencia" : esc(accName(m.cuenta))}, ${!conDia && (vista === "movs" || dh <= 0) ? esc(hhmm(m.ts)) : dh === 0 ? "hoy" : dh === 1 ? "ayer" : esc(new Date(m.ts).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: new Date(m.ts).getFullYear() !== new Date().getFullYear() ? "numeric" : undefined }))}`;
    return `<button class="mv-row" type="button" data-mvd="${esc(m.id)}"><span class="mv-ic" style="--cc:${accColor(id)};--cat:${catTono(isTr ? "Transferencia" : m.cat)}">${catIco(isTr ? "Transferencia" : m.cat)}${m.foto ? `<span class="ph">${svgI("voucher", 2)}</span>` : ""}</span><span class="mv-t"><b>${esc(title)}</b><small>${sub}</small></span><span class="mv-a"><b class="${m.tipo}">${m.tipo === "out" ? "−" : m.tipo === "in" ? "+" : ""}${esc(sinSol(m.monto, cur))}</b></span></button>`;
  }
  function fillMvFilters() {
    const meses = [...new Set(movs.map((m) => ymKey(new Date(m.ts))))].sort().reverse();
    const cats = [...new Set(movs.filter((m) => m.tipo !== "tr").map((m) => m.cat))].sort((a, b) => a.localeCompare(b, "es"));
    const sig = meses.join() + "|" + cats.join() + "|" + cuentas.map((c) => c.id + c.nombre).join();
    if (sig === mvSig) return; mvSig = sig;
    const mlab = (k) => { const [y, mm] = k.split("-").map(Number); const t = MESES_S[mm - 1]; return t.replace(/^./, (c) => c.toUpperCase()) + (y !== new Date().getFullYear() ? " " + y : ""); };
    if (mvF.mes && !meses.includes(mvF.mes)) mvF.mes = "";
    if (mvF.cta && !acc(mvF.cta)) mvF.cta = "";
    if (mvF.cat && !cats.includes(mvF.cat)) mvF.cat = "";
    $("mvMes").innerHTML = `<option value="">Mes</option>` + meses.map((k) => `<option value="${k}">${esc(mlab(k))}</option>`).join("");
    $("mvCta").innerHTML = `<option value="">Cuenta</option>` + cuentas.map((c) => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join("");
    $("mvCat").innerHTML = `<option value="">Categoría</option>` + cats.map((c) => `<option value="${esc(c)}">${catEmoji(c)} ${esc(c)}</option>`).join("");
    $("mvMes").value = mvF.mes; $("mvCta").value = mvF.cta; $("mvCat").value = mvF.cat; $("mvTipo").value = mvF.tipo;
  }
  function renderMovs() {
    { let b = $("misVou"); const n = movs.filter((m) => m.foto).length; if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "misVou"; b.className = "mis-v"; b.dataset.vista = "vou"; const c = $("mvChips"); c.parentElement.insertBefore(b, c); } b.hidden = !n; b.innerHTML = `${svgI("voucher", 1.5)}<span>Mis vouchers</span><b>${n}</b>${FLE}`; }
    fillMvFilters();
    ["mvMes", "mvCta", "mvCat", "mvTipo"].forEach((k) => $(k).classList.toggle("on", !!$(k).value));
    $("mvChips").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mvt === mvF.tipo)));
    const q = norm(mvF.q);
    const hits = movs.filter((m) => {
      if (mvF.mes && ymKey(new Date(m.ts)) !== mvF.mes) return false;
      if (mvF.cta && !touches(m, mvF.cta)) return false;
      if (mvF.cat && m.cat !== mvF.cat) return false;
      if (mvF.tipo === "foto" ? !m.foto : mvF.tipo && m.tipo !== mvF.tipo) return false;
      if (q && !norm(`${m.texto} ${m.desc} ${m.cat} ${num(m.monto)} ${accName(m.cuenta || m.desde)} ${m.tipo === "tr" ? accName(m.hacia) : ""} ${m.op || ""}`).includes(q)) return false;
      return true;
    }).sort((a, b) => b.ts - a.ts);
    const list = $("mvList");
    if (!hits.length) { list.innerHTML = `<div class="mv-empty"><span class="mv-ei">${svgI(movs.length ? "buscar" : "list", 1.5)}</span><b>${movs.length ? "No hay movimientos con esos filtros" : "Aún no hay movimientos"}</b>${movs.length ? `<button class="mv-more" type="button" data-mvclear="1">Quitar filtros</button>` : `<span class="h-sub">Toca + para registrar el primero.</span>`}</div>`; return; }
    // totals in one currency: the account's if one is chosen, else soles
    const cur = mvF.cta ? accCur(mvF.cta) : "PEN";
    let tin = 0, tout = 0;
    for (const m of hits) { if (m.tipo === "tr") continue; const v = mvF.cta ? m.monto : toPEN(m.monto, accCur(m.cuenta)); if (m.tipo === "in") tin += v; else tout += v; }
    let html = `<div class="mv-sum"><div class="in"><small>Entró</small><b>${esc(fmt(tin, cur))}</b></div><div class="out"><small>Salió</small><b>${esc(fmt(tout, cur))}</b></div><div><small>${tin - tout < 0 ? "Faltó" : "Quedó"}</small><b>${esc(fmt(tin - tout, cur))}</b></div></div><p class="mv-n">${hits.length} movimiento${hits.length === 1 ? "" : "s"}</p>`;
    const shown = hits.slice(0, mvLimit);
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    let day = "", group = [];
    const flush = () => { if (group.length) html += `<div class="mv-g">${group.join("")}</div>`; group = []; };
    const dayTot = new Map();
    for (const m of hits) { if (m.tipo === "tr") continue; const d = new Date(m.ts).toDateString(), v = mvF.cta ? m.monto : toPEN(m.monto, accCur(m.cuenta)); dayTot.set(d, (dayTot.get(d) || 0) + (m.tipo === "in" ? v : -v)); }
    for (const m of shown) {
      const d = new Date(m.ts), k = d.toDateString();
      if (k !== day) {
        flush(); day = k;
        const diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - t0) / 864e5);
        const lab = diff === 0 ? "Hoy" : diff === -1 ? "Ayer" : d.toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long", year: d.getFullYear() !== t0.getFullYear() ? "numeric" : undefined }).replace(/^./, (c) => c.toUpperCase());
        html += `<div class="mv-day">${esc(lab)}${Math.abs(dayTot.get(k) || 0) > .004 ? `<span>${dayTot.get(k) > 0 ? "+" : "−"}${esc(fmt(Math.abs(dayTot.get(k)), cur))}</span>` : ""}</div>`;
      }
      group.push(mvRow(m));
    }
    flush();
    if (hits.length > shown.length) html += `<button class="mv-more" type="button" data-mvmore="1">Ver ${Math.min(200, hits.length - shown.length)} más (${hits.length - shown.length} restantes)</button>`;
    const top = list.scrollTop; list.innerHTML = html; list.scrollTop = top;
    hydrateFotos(list);
  }
  let mvT = null;
  $("mvQ").addEventListener("input", () => { clearTimeout(mvT); mvT = setTimeout(() => { mvF.q = $("mvQ").value; mvLimit = 120; renderMovs(); }, 150); });
  [["mvMes", "mes"], ["mvCta", "cta"], ["mvCat", "cat"], ["mvTipo", "tipo"]].forEach(([id, k]) => $(id).addEventListener("change", () => { mvF[k] = $(id).value; mvLimit = 120; $("mvList").scrollTop = 0; renderMovs(); }));
  $("mvChips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; mvF.tipo = $("mvTipo").value = b.dataset.mvt; mvLimit = 120; buzz(5); $("mvList").scrollTop = 0; renderMovs(); b.scrollIntoView({ inline: "nearest", block: "nearest" }); });
  // ---- Compartir un movimiento: la foto del voucher o una constancia hecha por CAJA ----
  // La constancia dice que es un registro propio y solo pone el N° de operación si es el real del banco
  function filasMov(m) {
    const isTr = m.tipo === "tr", d = new Date(m.ts);
    return [["Fecha", cap(d.toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" }))], ["Hora", hhmm(m.ts)],
      ...(isTr ? [["Desde", accName(m.desde)], ["Hacia", accName(m.hacia)]] : [["Cuenta", accName(m.cuenta)], ...(m.tipo === "out" ? [["Categoría", m.cat]] : [])]),
      ...(m.op ? [["N° de operación", m.op]] : [])];
  }
  async function constancia(m) {
    const isTr = m.tipo === "tr", cur = accCur(isTr ? m.desde : m.cuenta), F = getComputedStyle(document.body).fontFamily, W = 1080, filas = filasMov(m);
    try { await Promise.all([400, 500, 600].map((w) => document.fonts.load(`${w} 40px ${F}`))); } catch (e) {}
    const cv = document.createElement("canvas"), x = cv.getContext("2d"), f = (w, s) => { x.font = `${w} ${s}px ${F}`; };
    const parte = (s, max, n) => { const out = [""]; for (const w of String(s).split(/\s+/)) { const j = (out[out.length - 1] + " " + w).trim(); if (x.measureText(j).width <= max || !out[out.length - 1]) out[out.length - 1] = j; else out.push(w); } if (out.length > n) { out.length = n; out[n - 1] += "…"; } return out.map((l) => { if (x.measureText(l).width <= max) return l; while (l.length > 1 && x.measureText(l + "…").width > max) l = l.slice(0, -1); return l + "…"; }); };
    f(500, 46); const tit = parte(isTr ? "Entre mis cuentas" : m.desc || m.texto || "Movimiento", 780, 2);
    const y0 = 110, yA = y0 + 250, yT = yA + 170, yF = yT + tit.length * 60 + 50, H = yF + filas.length * 92 + 60, HT = H + 190;
    cv.width = W; cv.height = HT;
    const g = x.createLinearGradient(0, 0, W, HT); g.addColorStop(0, "#123a28"); g.addColorStop(1, "#071a11"); x.fillStyle = g; x.fillRect(0, 0, W, HT);
    // papel con el borde de abajo cortado
    x.fillStyle = "#fbfaf4"; x.beginPath(); x.moveTo(70, y0 + 40); x.arcTo(70, y0, 110, y0, 40); x.lineTo(W - 110, y0); x.arcTo(W - 70, y0, W - 70, y0 + 40, 40); x.lineTo(W - 70, H);
    const n = 24, dx = (W - 140) / n; for (let i = 0; i < n; i++) { x.lineTo(W - 70 - dx * (i + .5), H + 24); x.lineTo(W - 70 - dx * (i + 1), H); } x.closePath(); x.fill();
    const col = m.tipo === "in" ? "#17714a" : m.tipo === "tr" ? "#27608f" : "#14281f";
    x.textAlign = "center"; x.fillStyle = "#6b776f"; f(500, 38); x.fillText(isTr ? "Transferencia" : m.tipo === "in" ? "Ingreso" : "Gasto", W / 2, y0 + 105);
    const mt = SYM[cur] + " " + num(m.monto); let s = 132; do { f(600, s); s -= 6; } while (x.measureText(mt).width > 800 && s > 50); x.fillStyle = col; x.fillText(mt, W / 2, yA);
    x.fillStyle = "#14281f"; f(500, 46); tit.forEach((l, i) => x.fillText(l, W / 2, yT - 60 + i * 60));
    x.strokeStyle = "#14281f33"; x.lineWidth = 3; x.setLineDash([12, 12]); x.beginPath(); x.moveTo(130, yF - 60); x.lineTo(W - 130, yF - 60); x.stroke(); x.setLineDash([]);
    filas.forEach(([k, v], i) => { const y = yF + 24 + i * 92; x.textAlign = "left"; x.fillStyle = "#6b776f"; f(400, 36); x.fillText(k, 130, y); x.textAlign = "right"; x.fillStyle = "#14281f"; f(500, 38); x.fillText(parte(v, 500, 1)[0], W - 130, y); });
    x.textAlign = "center"; x.fillStyle = "#e8cf97"; f(600, 40); x.fillText("MANDO", W / 2, H + 100); x.fillStyle = "#ffffffa8"; f(400, 28); x.fillText("Registro personal. No reemplaza el voucher del banco.", W / 2, H + 145);
    return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("imagen"))), "image/jpeg", .92));
  }
  async function voucherBlob(key) {
    await fotoUrl(key, "full"); const r = await fotoGet(key); if (!r) return null;
    return typeof r.full === "string" ? (await fetch(r.full)).blob() : r.full;
  }
  function compartirMov(id) {
    const m = movs.find((x) => x.id === id); if (!m) return;
    clearTimeout(sheetT);
    $("sheet").dataset.kind = "comparte"; $("sheetTitle").textContent = "Compartir";
    $("sheetBody").innerHTML = `<div class="shr">${m.foto ? `<div class="tkd-seg" role="group" aria-label="Qué compartir"><button type="button" data-cq="v">Voucher original</button><button type="button" data-cq="c">Constancia</button></div>` : ""}
      <div class="shr-i" id="cmpI" aria-live="polite"></div><button class="oro" type="button" id="cmpGo"></button><button class="opt block" type="button" id="cmpDl">Descargar imagen</button></div>`;
    const box = $("cmpI"), go = $("cmpGo"), dl = $("cmpDl"), hecho = {}; let q = "", file = null;
    go.textContent = canShareImg() ? "Compartir" : "Descargar"; dl.hidden = !canShareImg();
    const pon = async (k) => {
      q = k; file = null; go.disabled = dl.disabled = true; box.innerHTML = `<p>Preparando…</p>`;
      $("sheetBody").querySelectorAll("[data-cq]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cq === k)));
      let b = hecho[k]; if (!b) try { b = hecho[k] = await (k === "v" ? voucherBlob(m.foto) : constancia(m)); } catch (e) { b = null; }
      if (q !== k || !box.isConnected) return;
      if (!b) { box.innerHTML = `<p>${k === "v" ? "No encuentro la foto en este equipo. Revisa tu internet o comparte la constancia." : "No pude preparar la imagen."}</p>`; return; }
      const ext = /png/.test(b.type) ? "png" : /webp/.test(b.type) ? "webp" : "jpg";
      file = new File([b], `${k === "v" ? "voucher" : "constancia"}-${ymdOf(m.ts)}.${ext}`, { type: b.type || "image/jpeg" });
      const u = URL.createObjectURL(b), im = new Image(); im.alt = k === "v" ? "Voucher" : "Constancia"; im.onload = im.onerror = () => URL.revokeObjectURL(u); im.src = u; box.replaceChildren(im); go.disabled = dl.disabled = false;
    };
    const baja = () => { if (!file) return; const a = document.createElement("a"), u = URL.createObjectURL(file); a.href = u; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 30000); toast("Imagen descargada"); };
    go.onclick = () => { if (!file) return; if (!canShareImg()) return baja(); window.__cajaExt = Date.now(); navigator.share({ files: [file] }).catch((e) => { if (e && e.name !== "AbortError") baja(); }); };
    dl.onclick = baja;
    $("sheetBody").querySelectorAll("[data-cq]").forEach((b) => { b.onclick = () => pon(b.dataset.cq); });
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
    pon(m.foto ? "v" : "c");
  }
  function movDetail(id) {
    const m = movs.find((x) => x.id === id); if (!m) return;
    clearTimeout(sheetT);
    const isTr = m.tipo === "tr", aid = isTr ? m.desde : m.cuenta, cur = accCur(aid);
    const d = new Date(m.ts);
    const rows = [
      ["Fecha", cap(d.toLocaleDateString("es-PE", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).replace(/\./g, "")) + ", " + hhmm(m.ts)],
      ...(isTr ? [["Desde", accName(m.desde)], ["Hacia", accName(m.hacia) + (m.montoDest != null ? " · recibe " + fmt(m.montoDest, accCur(m.hacia)) : "")]] : [["Cuenta", accName(m.cuenta)], ["Categoría", m.cat]]),
      ...(m.orig && m.orig.moneda ? [["Monto original", fmt(m.orig.monto, m.orig.moneda) + (m.orig.tc ? " · TC " + m.orig.tc : "")]] : []),
      [m.op ? "N° de operación" : "Código en CAJA", m.op || opCode(m.ts)],
      ["Lo que escribiste", m.texto],
    ];
    $("sheet").dataset.kind = "mov"; $("sheetTitle").textContent = isTr ? "Transferencia" : m.tipo === "in" ? "Ingreso" : "Gasto";
    $("sheetBody").innerHTML = `<div class="md-top"><span class="mv-ic" style="--cc:${accColor(aid)};--cat:${catTono(isTr ? "Transferencia" : m.cat)}">${catIco(isTr ? "Transferencia" : m.cat)}</span><span class="amt ${m.tipo}">${m.tipo === "out" ? "−" : m.tipo === "in" ? "+" : ""}${esc(fmt(m.monto, cur))}</span><span class="ds">${esc(isTr ? "Entre tus cuentas" : m.desc || m.texto)}</span></div>
      <div class="md-sh"><button class="oro" type="button" id="mdSh">${svgI("share", 1.8)}Compartir ${m.foto ? "voucher" : "constancia"}</button>${m.foto ? "" : `<button class="opt" type="button" id="mdAdj">${svgI("voucher", 1.6)}Adjuntar voucher</button>`}</div>
      ${m.foto ? `<button class="md-foto" type="button" data-foto="${esc(m.foto)}" data-fotomov="${esc(m.id)}" aria-label="Ver voucher"><img data-fimg="${esc(m.foto)}" alt="Voucher"></button>` : ""}
      <div class="md-rows">${rows.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}</div>
      <div class="md-acts"><button class="opt" type="button" data-editmov="${esc(m.id)}">✎ Editar</button><button class="opt" type="button" data-dup="${esc(m.id)}">↻ Repetir</button><button class="opt danger" type="button" id="mdDel">Eliminar</button></div>`;
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
    if (m.foto) hydrateFotos($("sheetBody"));
    $("mdSh").onclick = () => compartirMov(m.id);
    if ($("mdAdj")) $("mdAdj").onclick = () => pickVouchers(m.id);
    $("mdDel").onclick = (e) => {
      const b = e.currentTarget;
      if (b.dataset.armed !== "1") { b.dataset.armed = "1"; b.classList.add("armed"); b.textContent = "¿Seguro?"; buzz(10); setTimeout(() => { if (b.isConnected) { b.dataset.armed = ""; b.classList.remove("armed"); b.textContent = "Eliminar"; } }, 4000); return; }
      closeSheet(); borrarMov(m.id);
    };
  }
  // delete with a 5-second undo: the photo and the recurring-payment mark are only released once the undo is gone
  async function borrarMov(id) {
    const m = movs.find((x) => x.id === id); if (!m) return;
    await store.remove(id); buzz(20);
    toast(`Movimiento eliminado${m.foto ? " (con su voucher)" : ""}`, async () => {
      const doc = { ...m }; delete doc.id; await store.add(doc); buzz(10);
    }, async () => { await releaseFijo(m).catch(() => {}); if (m.foto) await dropFoto(m.foto).catch(() => {}); });
  }
  // ---- toast (with optional undo) ----
  let toastT = null, toastUndo = null, toastDone = null;
  function toastEnd(run) {
    clearTimeout(toastT); const done = toastDone; toastUndo = null; toastDone = null;
    $("toast").classList.remove("open"); setTimeout(() => { if (!$("toast").classList.contains("open")) $("toast").hidden = true; }, 220);
    if (run && done) done();
  }
  function toast(text, undo, done) {
    if (toastDone) toastEnd(true);
    $("toastT").textContent = text; $("toastU").hidden = !undo;
    toastUndo = undo || null; toastDone = done || null;
    $("toast").hidden = false; requestAnimationFrame(() => $("toast").classList.add("open"));
    clearTimeout(toastT); toastT = setTimeout(() => toastEnd(true), undo ? 5500 : 2600);
  }
  $("toastU").addEventListener("click", async () => { const u = toastUndo; toastEnd(false); if (u) { await u(); toast("Listo, lo deshice"); } });
  // ---- Registrar (+) ----
  function regSheet() {
    clearTimeout(sheetT);
    $("sheet").dataset.kind = ""; $("sheetTitle").textContent = "Registrar";
    $("sheetBody").innerHTML = `<div class="reg-grid">
      <button class="reg-b hero" type="button" data-reg="scan"><span class="ic">${svgI("scan", 2.2)}</span><b>Escanear voucher</b><small>Toma una foto al voucher (impreso o en otra pantalla) y lo leo solo</small></button>
      <button class="reg-b scan2" type="button" data-reg="subir"><span class="ic">${svgI("voucher", 2)}</span><b>Subir voucher</b><small>Captura, foto o PDF del banco</small></button>
      <button class="reg-b ft" type="button" data-reg="fotos"><span class="ic">${svgI("fotos", 2)}</span><b>Foto al chat</b><small>Para guardarla con un comentario</small></button>
      <button class="reg-b out" type="button" data-reg="gasto"><span class="ic">${svgI("gasto", 2)}</span><b>Gasto</b><small>Lo que pagaste</small></button>
      <button class="reg-b in" type="button" data-reg="ingreso"><span class="ic">${svgI("ingreso", 2)}</span><b>Ingreso</b><small>Lo que te entró</small></button>
      <button class="reg-b tr" type="button" data-reg="transferir"><span class="ic">${svgI("transferir", 2)}</span><b>Transferir</b><small>Entre tus cuentas</small></button>
      <button class="reg-b" type="button" data-reg="escribir"><span class="ic">${svgI("chat", 2)}</span><b>Escribir</b><small>“pagué 18 de menú”</small></button></div>`;
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
  }
  function doReg(k) {
    closeSheet();
    if (!store) return;
    if (k === "scan") { const i = $("vcFile"); i.value = ""; i.click(); return; }
    if (k === "subir") return pickVouchers();
    if (k === "fotos") { setVista("chat", true); return pickPhotos(); }
    if (k === "escribir") { setVista("chat", true); setTimeout(() => $("entrada").focus(), 60); return; }
    setVista("chat", true); runAction(k);
  }
  $("vcFile").addEventListener("change", () => { const fs = [...$("vcFile").files]; $("vcFile").value = ""; if (fs.length) queueVouchers(fs, "file"); });
  $("tbPlus").addEventListener("click", () => { buzz(8); ($("sheet").hidden ? tecladoSheet() : closeSheet()); });
  document.addEventListener("click", (ev) => {
    const t = ev.target.closest("button"); if (!t || !$("app").contains(t)) return;
    if (t.dataset.vista) { closeSheet(); return setVista(t.dataset.vista); }
    if (t.dataset.chat) return openChat(t.dataset.chat);
    if (t.id === "chatBack") return closeChat();
    if (t.dataset.reg) return doReg(t.dataset.reg);
    if (t.dataset.tk) return tecladoSheet(t.dataset.tk);
    if (t.dataset.budget) return budgetSheet();
    if (t.dataset.mvd) return movDetail(t.dataset.mvd);
    if (t.dataset.mvmore) { mvLimit += 200; return renderMovs(); }
    if (t.dataset.mvclear) { Object.assign(mvF, { q: "", mes: "", cta: "", cat: "", tipo: "" }); $("mvQ").value = ""; mvSig = ""; return renderMovs(); }
  });
  // the home screen keeps its "hace X min" fresh
  setInterval(() => { if (vista === "inicio" && document.visibilityState === "visible" && $("sheet").hidden) renderHome(); }, 60000);
  setVista(vista, true);
  // the phone keyboard is open: hide the bottom tabs to leave room (only follows the real keyboard,
  // so a tap on a button never moves the screen under the finger)
  if (window.visualViewport) {
    let full = window.innerHeight;
    const kb = () => { const vv = window.visualViewport; if (!document.activeElement || !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) full = Math.max(full, vv.height); $("app").classList.toggle("kb-open", vv.height < full * 0.78 && matchMedia("(max-width: 959px)").matches); };
    window.visualViewport.addEventListener("resize", kb); window.addEventListener("orientationchange", () => { full = 0; setTimeout(kb, 400); });
  }
  applyPrefs();
  render();
  connect();
})();
