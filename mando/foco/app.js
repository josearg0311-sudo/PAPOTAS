(() => {
  // ---------- helpers ----------
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* "1,200" y "1.200" son miles; "12,50" son céntimos. */
  function montoDe(v) { let s = String(v); const c = s.lastIndexOf(","), q = s.lastIndexOf("."); if (c >= 0 && q >= 0) { const d = c > q ? "," : "."; s = s.split(d === "," ? "." : ",").join("").replace(d, "."); } else if (c >= 0 || q >= 0) { const P = s.split(c >= 0 ? "," : "."); s = P.length > 2 || (P[1].length === 3 && /^[1-9]/.test(P[0])) ? P.join("") : P.join("."); } return parseFloat(s) || 0; }
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseYmd = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const today = () => ymd(new Date());
  const DAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const DAY1 = ["D", "L", "M", "X", "J", "V", "S"];
  const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
  const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  // ---------- themes ----------
  const THEMES = [
    ["agenda", "Agenda", "Azul marino y dorado", "#070a16", "#131530", "#a3a1ff", "#ffffff"],
    ["eclipse", "Eclipse", "Negro con azul noche", "#010206", "#060a16", "#16264f", "#eef2fb"],
    ["neon", "Neón", "Negro, cian y magenta", "#050508", "#0d0d16", "#00e1ff", "#f4f7ff"],
    ["cobalto", "Cobalto", "Azul marino profundo", "#060d2b", "#0c1640", "#6aa8ff", "#eef3ff"],
    ["medianoche", "Medianoche", "Negro y azul", "#070b14", "#0e1525", "#4f8cff", "#eef3ff"],
    ["aurora", "Aurora", "Ciruela y rosa", "#17131f", "#211b2b", "#ff7eb3", "#f6f1fb"],
    ["oceano", "Océano", "Azul noche y celeste", "#0f1720", "#17222e", "#5fd0f0", "#eef5fb"],
    ["bosque", "Bosque", "Verde noche y lima", "#111a17", "#1a2521", "#a6e36b", "#eef6f1"],
    ["ambar", "Ámbar", "Grafito y dorado", "#16140f", "#211e17", "#ffc94d", "#f8f3e7"],
    ["atardecer", "Atardecer", "Café cálido y coral", "#17120f", "#231c18", "#ff8a65", "#f9efe6"],
  ];
  if (ls.get("foco-theme-v2", "") !== "1") { ls.set("foco-theme", "medianoche"); ls.set("foco-theme-v2", "1"); }
  if (ls.get("foco-theme-v3", "") !== "1") { ls.set("foco-theme", "eclipse"); ls.set("foco-theme-v3", "1"); }
  if (ls.get("foco-theme-v4", "") !== "1") { ls.set("foco-theme", "agenda"); ls.set("foco-theme-v4", "1"); }
  let theme = ls.get("foco-theme", "agenda"); if (!THEMES.some((t) => t[0] === theme)) theme = "agenda";
  let density = ls.get("foco-density", "comoda"); document.documentElement.dataset.density = density;
  let sounds = ls.get("foco-sounds", "1") === "1";
  function applyTheme(k) { document.documentElement.dataset.theme = k; const T = THEMES.find((t) => t[0] === k), m = document.querySelector('meta[name="theme-color"]'); if (m && T) m.content = T[3]; }
  applyTheme(theme);
  // ---------- little sounds (Web Audio, no files) ----------
  let actx = null;
  const AC = () => { try { if (!actx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; actx = new C(); } if (actx.state === "suspended") actx.resume().catch(() => {}); } catch (e) { return null; } return actx; };
  function blip(kind = "done") {
    if (!sounds) return; const c = AC(); if (!c) return; const t = c.currentTime;
    const notes = kind === "party" ? [523, 659, 784, 1047] : kind === "lvl" ? [392, 523, 659, 784, 1047] : kind === "tick" ? [1200] : kind === "soft" ? [520] : [660, 990];
    notes.forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain(), st = t + i * 0.085, dur = kind === "tick" ? 0.035 : 0.17, peak = kind === "tick" ? 0.035 : 0.16;
      o.type = kind === "tick" ? "triangle" : "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(peak, st + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, st + dur);
      o.connect(g).connect(c.destination); o.start(st); o.stop(st + dur + 0.03);
    });
  }
  const buzz = (ms = 10) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  function nice(dateStr) {
    if (!dateStr) return "";
    const t = today(), d = parseYmd(dateStr), diff = Math.round((d - parseYmd(t)) / 864e5);
    if (diff === 0) return "Hoy"; if (diff === 1) return "Mañana"; if (diff === -1) return "Ayer";
    if (diff > 1 && diff < 7) return DAYS[d.getDay()].replace(/^./, (c) => c.toUpperCase());
    return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}${d.getFullYear() !== new Date().getFullYear() ? " " + d.getFullYear() : ""}`;
  }
  const ICON = {
    pagos: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10.5h18M16 15h2"/><path d="M7 6V4.5h10V6"/>',
    fechas: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="m12 12.4.9 1.9 2 .2-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.2z"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    board: '<rect x="3.5" y="4" width="5" height="16" rx="1.5"/><rect x="9.5" y="4" width="5" height="11" rx="1.5"/><rect x="15.5" y="4" width="5" height="7" rx="1.5"/>',
    hoy: '<path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/><circle cx="12" cy="12" r="4.2"/>',
    listas: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.3"/><circle cx="4.5" cy="12" r="1.3"/><circle cx="4.5" cy="18" r="1.3"/>',
    habitos: '<path d="M12 21c-4.4 0-7-2.9-7-6.6 0-3.4 2.6-5.6 3.8-8.9.4 2.6 2 3.6 2.8 3.6C11.8 6.6 13 4.4 13.8 3c1.6 2.4 5.2 5.9 5.2 11.4 0 3.7-2.6 6.6-7 6.6z"/>',
    agenda: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    star: '<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
    send: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.5h5M12 2.5V6"/>',
    left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    menu: '<circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/>',
    sync: '<path d="M20 11a8 8 0 0 0-14.6-4.4M4 4v3.6h3.6M4 13a8 8 0 0 0 14.6 4.4M20 20v-3.6h-3.6"/>',
    save: '<path d="M12 3v11M7.5 9.5 12 14l4.5-4.5"/><path d="M4 15v3a2.5 2.5 0 0 0 2.5 2.5h11A2.5 2.5 0 0 0 20 18v-3"/>',
    repeat: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    avisos: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  };
  const svgI = (k, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
  const CHISPA = ["#f6d795", "#e6b85b", "#fff", "#8fb4ff", "#cf9c40"], COLORS = ["#ff8a65", "#6fe3b5", "#8fd0ff", "#ffc93c", "#c3b2ff", "#ff7b9c", "#9be15d", "#5fd4e6"];
  const EMOJIS = ["📝", "🏠", "💼", "🛒", "🎓", "💪", "💧", "📖", "🧘", "🏃", "🍎", "😴", "💰", "🎯", "🎵", "✈️", "🧹", "💊", "📵", "🌱", "☕", "🐶", "❤️", "⭐"];

  // ---------- state ----------
  let lists = [], tasks = [], habits = [], focusLog = {}, moodLog = {}, blocks = [], dias = [], plants = [];
  let agView = (() => { try { return localStorage.getItem("foco-agview") || "dia"; } catch (e) { return "dia"; } })(), agSlot = null;
  let ready = false, readyT = null, lastPct = 0, lastLv = 0;
  let view = "hoy", openList = null, calMonth = new Date(), calSel = today(), showDone = {};
  let store = null, userName = "", undoT = null;

  const toMin = (hm) => { const [h, m] = String(hm || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
  const fromMin = (m) => { m = Math.max(0, Math.min(24 * 60 - 1, Math.round(m))); return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
  const durTxt = (min) => { const h = Math.floor(min / 60), m = min % 60; return h && m ? `${h} h ${m} min` : h ? `${h} h` : `${m} min`; };
  const timeTxt = (x) => x.time ? (x.end ? `${x.time}–${x.end}` : x.time) : "";
  // ---------- quick-add parser ----------
  const REP_LABEL = { diaria: "Cada día", laborables: "Lun a vie", semanal: "Cada semana", mensual: "Cada mes" };
  const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
  const validYmd = (y, m, d) => m >= 0 && m < 12 && d >= 1 && d <= daysIn(y, m);
  function nextDue(d, rep, rday) {
    const x = parseYmd(d || today());
    if (rep === "diaria") return ymd(addDays(x, 1));
    if (rep === "semanal") return ymd(addDays(x, 7));
    if (rep === "laborables") { let y = addDays(x, 1); while (y.getDay() === 0 || y.getDay() === 6) y = addDays(y, 1); return ymd(y); }
    if (rep === "mensual") { const day = rday || x.getDate(); const n = new Date(x.getFullYear(), x.getMonth() + 1, 1); return ymd(new Date(n.getFullYear(), n.getMonth(), Math.min(day, daysIn(n.getFullYear(), n.getMonth())))); }
    return null;
  }
  function parseQuick(text, baseDay) {
    let t = " " + text + " ";
    const out = { title: "", due: null, time: null, prio: false, list: null, listNew: null, rep: "" };
    const MES = { enero: 0, febrero: 1, marzo: 2, abril: 3, mayo: 4, junio: 5, julio: 6, agosto: 7, septiembre: 8, setiembre: 8, octubre: 9, noviembre: 10, diciembre: 11 };
    const bad = (m) => { if (!out.bad) out.bad = m; };
    const now = new Date();
    const take = (re, fn) => { const m = t.match(re); if (m) { fn(m); t = t.replace(re, " "); } };
    take(/\s(!!+|urgente)\s/i, () => { out.prio = true; out.urg = true; });
    take(/\s(!|importante)\s/i, () => { out.prio = true; });
    take(/\s(?:de\s+lunes\s+a\s+viernes|entre\s+semana|d[ií]as\s+laborables)\s/i, () => { out.rep = "laborables"; });
    if (!out.rep) take(/\s(?:cada\s+d[ií]a|todos\s+los\s+d[ií]as|diari[oa]mente|diari[oa])\s/i, () => { out.rep = "diaria"; });
    if (!out.rep) take(/\s(?:cada\s+semana|semanal(?:mente)?|todas\s+las\s+semanas)\s/i, () => { out.rep = "semanal"; });
    if (!out.rep) take(/\s(?:de\s+)?(?:cada\s+mes|mensual(?:mente)?|todos\s+los\s+meses)\s/i, () => { out.rep = "mensual"; });
    // "de la mañana", "por la tarde", "en la noche": the part of the day decides am/pm (and is never the date "mañana")
    take(/\s(?:de|en|por)\s+la\s+(mañana|manana|tarde|noche|madrugada)(?=\s)/i, (m) => { out.part = /^ma|madr/i.test(m[1]) ? "am" : "pm"; });
    take(/\s#([\p{L}\p{N}_-]+)/u, (m) => {
      const q = norm(m[1]);
      const hit = lists.find((l) => norm(l.name) === q) || lists.find((l) => norm(l.name).startsWith(q));
      if (hit) out.list = hit.id; else out.listNew = m[1].replace(/^./, (c) => c.toUpperCase());
    });
    // money: "120 soles", "S/ 45.50", "$20", "15 dólares" → this task is a payment
    take(/\s(?:s\/\.?\s*(\d[\d.,]*\d|\d)|(?:us)?\$\s*(\d[\d.,]*\d|\d)|(\d[\d.,]*\d|\d)\s*(soles|sol|lucas|d[oó]lares|usd))(?=\s)/i, (m) => {
      const v = montoDe(m[1] || m[2] || m[3]); if (v > 0) { out.monto = v; out.moneda = m[2] || /d[oó]lar|usd/i.test(m[4] || "") ? "USD" : "PEN"; }
    });
    // ranges: "de 9 a 11", "10am a 12pm", "8:30-10", "de 14 a 16h"
    { const re = /\s(de\s+|desde\s+las\s+|desde\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|h|hrs)?\s*(?:a|-|–|hasta)\s*(?:las\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|h|hrs)?(?=\s)/i, mm = t.match(re);
      if (mm && (mm[1] || mm[3] || mm[4] || mm[6] || mm[7]) && !/^\s*(kilos?|kg|veces|personas|horas|dias|días|litros|unidades)\b/i.test(t.slice(mm.index + mm[0].length))) take(re, (m) => {
      let h1 = +m[2], h2 = +m[5]; const mi1 = m[3] ? +m[3] : 0, mi2 = m[6] ? +m[6] : 0;
      let a1 = (m[4] || "").toLowerCase(), a2 = (m[7] || "").toLowerCase();
      if (out.part && !/^[ap]/.test(a1) && !/^[ap]/.test(a2)) { a2 = out.part; if (!(out.part === "pm" && h1 > h2 && h1 < 12)) a1 = out.part; }
      const fix = (h, a) => { if (a.startsWith("p") && h < 12) return h + 12; if (a.startsWith("a") && h === 12) return 0; return h; };
      h2 = fix(h2, a2); h1 = fix(h1, a1);
      if (!a1 && !a1.length && a2.startsWith("p") && h1 + 12 < h2 + (mi2 ? 1 : 0)) h1 += 12;
      if (!a1 && !a2 && !/h/.test((m[4] || "") + (m[7] || ""))) { if (h1 >= 1 && h1 <= 7) h1 += 12; if (h2 <= h1 && h2 + 12 < 24 && h2 + 12 > h1) h2 += 12; }
      if (h2 * 60 + mi2 <= h1 * 60 + mi1 && !a2 && h2 < 12 && (h2 + 12) * 60 + mi2 > h1 * 60 + mi1) h2 += 12;
      if (h1 > 23 || h2 > 23 || mi1 > 59 || mi2 > 59) bad(`${m[0].trim()} no es un horario válido`);
      else if (h2 * 60 + mi2 === h1 * 60 + mi1) bad("La hora de inicio y fin son iguales");
      else { out.time = `${pad(h1)}:${pad(mi1)}`; out.end = `${pad(h2)}:${pad(mi2)}`; if (h2 * 60 + mi2 < h1 * 60 + mi1) out.night = true; }
    }); }
    take(/\s(?:en|dentro\s+de)\s+(media\s+hora|una?\s+hora(?:\s+y\s+media)?|(\d+(?:[.,]5)?)\s*(h|hrs?|horas?|min|mins|minutos?))(?=\s)/i, (m) => {
      const v = norm(m[1]), n = m[2] ? parseFloat(m[2].replace(",", ".")) : 0, k = v.startsWith("media") ? 30 : !m[2] ? (/media/.test(v) ? 90 : 60) : /^m/i.test(m[3]) ? n : n * 60;
      if (out.time || k <= 0 || k > 2880) return; const z = new Date(now.getTime() + k * 6e4); out.time = `${pad(z.getHours())}:${pad(z.getMinutes())}`; out.due = ymd(z);
    });
    take(/\s(?:por|durante|dura|que dura)\s+(\d+(?:[.,]5)?)\s*(h|hr|hrs|hora|horas|min|mins|minutos)(?=\s)/i, (m) => { const n = parseFloat(m[1].replace(",", ".")); out.dur = /^m/i.test(m[2]) ? Math.round(n) : Math.round(n * 60); });
    if (!out.dur) take(/\s(?:por|durante|dura|que dura)\s+(media\s+hora|una\s+hora\s+y\s+media|una\s+hora|1h30|1\s*h\s*30)(?=\s)/i, (m) => { const v = norm(m[1]); out.dur = v.startsWith("media") ? 30 : /y media/.test(v) ? 90 : v.startsWith("una") ? 60 : 90; });
    if (!out.dur) take(/\s(?:por|durante|dura|que dura)\s+(un|una|dos|tres|cuatro|cinco|seis|siete|ocho)\s+(horas?|minutos?)(\s+y\s+media)?(?=\s)/i, (m) => { const N = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8 }[norm(m[1])]; out.dur = /^h/i.test(m[2]) ? N * 60 + (m[3] ? 30 : 0) : N; });
    if (!out.time) take(/\s(?:a las\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|hrs?|h)(?=\s)/i, (m) => {
      let h = +m[1]; const mi = m[2] ? +m[2] : 0; const ap = (m[3] || "").toLowerCase();
      if (/^[ap]/.test(ap) && (h < 1 || h > 12)) return bad(`${m[0].trim()} no es una hora válida`);
      if (ap.startsWith("p") && h < 12) h += 12; if (ap.startsWith("a") && h === 12) h = 0;
      if (h < 24 && mi < 60) out.time = `${pad(h)}:${pad(mi)}`; else bad(`${m[0].trim()} no es una hora válida`);
    });
    if (!out.time) take(/\s(?:a las\s+)?(\d{1,2}):(\d{2})(?=\s)/i, (m) => { let h = +m[1]; if (out.part === "pm" && h < 12) h += 12; if (out.part === "am" && h === 12) h = 0; if (h < 24 && +m[2] < 60) out.time = `${pad(h)}:${m[2]}`; else bad(`${m[1]}:${m[2]} no es una hora válida`); });
    if (!out.time) take(/\sa las\s+(\d{1,2})(?:\s+(?:de la|en la|por la)\s+(mañana|tarde|noche))?(?=\s)/i, (m) => { let h = +m[1]; const part = (m[2] || (out.part === "am" ? "mañana" : out.part === "pm" ? "tarde" : "")).toLowerCase(); if (h > 23) return bad(`"a las ${h}" no es una hora válida`); if (part === "mañana") { if (h === 12) h = 0; } else if (part) { if (h < 12) h += 12; } else { if (h >= 1 && h <= 7) h += 12; else if (h >= 8 && h <= 11) out.ambig = true; } if (h < 24) out.time = `${pad(h)}:00`; });
    take(/\spasado\s+mañana\s/i, () => { out.due = ymd(addDays(now, 2)); });
    if (!out.due) take(/\smañana\s/i, () => { out.due = ymd(addDays(now, 1)); });
    if (!out.due) take(/\shoy\s/i, () => { out.due = ymd(now); });
    if (!out.due) take(/\sayer\s/i, () => { out.due = ymd(addDays(now, -1)); });
    if (!out.due) take(/\s(el\s+|este\s+|próximo\s+|proximo\s+)?(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\s/i, (m) => {
      const want = DAYS.findIndex((d) => norm(d) === norm(m[2]));
      let diff = (want - now.getDay() + 7) % 7; if (diff === 0 && !/^este/i.test(m[1] || "")) diff = 7; out.due = ymd(addDays(now, diff));
    });
    const fullDate = (d, mo, y, explicitYear, label) => {
      if (mo < 0 || mo > 11) return bad(`${label}: el mes no existe`);
      if (!explicitYear) { y = now.getFullYear(); if (validYmd(y, mo, d) && ymd(new Date(y, mo, d)) < today()) y++; }
      if (!validYmd(y, mo, d)) {
        if (!explicitYear && d === 29 && mo === 1) { let yy = y; while (!validYmd(yy, 1, 29)) yy++; return bad(`El 29 de febrero no existe en ${y}. El próximo es en ${yy}`); }
        return bad(`El ${d} de ${MONTHS[mo]}${explicitYear ? " de " + y : ""} no existe (${MONTHS[mo]} tiene ${daysIn(y, mo)} días)`);
      }
      out.due = ymd(new Date(y, mo, d)); if (out.rep === "mensual") out.rday = d;
    };
    if (!out.due) take(/\s(?:el\s+|para\s+el\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=\s)/i, (m) => { let y = m[3] ? +m[3] : 0; if (y && y < 100) y += 2000; fullDate(+m[1], +m[2] - 1, y, !!m[3], m[0].trim()); });
    if (!out.due) take(/\s(?:el\s+|para\s+el\s+)?(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+(?:de|del)\s+(\d{4}))?(?=\s)/i, (m) => fullDate(+m[1], MES[norm(m[2])], m[3] ? +m[3] : 0, !!m[3], m[0].trim()));
    if (!out.due) take(/\s(?:el\s+|cada\s+)(\d{1,2})(?:\s+de)?(?=\s)/i, (m) => {
      const d = +m[1]; if (d < 1 || d > 31) return bad(`No existe el día ${d}`);
      let y = now.getFullYear(), mo = now.getMonth();
      if (out.rep === "mensual") {
        // "el 31 de cada mes": every month on its 31st, or its last day when it has fewer
        out.rday = d; let c = new Date(y, mo, Math.min(d, daysIn(y, mo)));
        if (ymd(c) < today()) c = new Date(y, mo + 1, Math.min(d, daysIn(y, mo + 1)));
        out.due = ymd(c); return;
      }
      if (d < now.getDate()) { mo++; if (mo > 11) { mo = 0; y++; } }
      if (!validYmd(y, mo, d)) return bad(`${cap1(MONTHS[mo])} no tiene día ${d} (tiene ${daysIn(y, mo)} días)`);
      out.due = ymd(new Date(y, mo, d));
    });
    if (out.rep === "mensual" && out.due && !out.rday) out.rday = parseYmd(out.due).getDate();
    let auto = false;
    if ((out.time || out.rep) && !out.due) { out.due = baseDay || ymd(now); auto = true; }
    const nowHM = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    // "a las 8" said in the evening means 8pm when 8am already passed today
    if (out.ambig && out.time && out.due === ymd(now) && out.time <= nowHM) { const h = +out.time.slice(0, 2) + 12; if (h < 24) out.time = `${pad(h)}:${out.time.slice(3)}`; out.guess = true; }
    else if (out.ambig) out.guess = true;
    delete out.ambig; delete out.part;
    if (out.time && out.dur && !out.end) { const e = toMin(out.time) + out.dur; out.end = fromMin(e % 1440); if (e >= 1440) out.night = true; }
    if (out.time || out.end) delete out.dur;
    // "gimnasio de 7 a 8" written at 10am: today's 7am already passed, so it is tomorrow's (the preview shows it)
    if (auto && !out.rep && out.time && out.due === ymd(now) && !baseDay && out.time < nowHM && !(out.end && out.end > nowHM)) out.due = ymd(addDays(now, 1));
    if (out.rep && out.due) {
      // a repeating task created after its time today starts on the next occurrence
      if (auto && out.time && out.due === ymd(now) && out.time <= nowHM) out.due = nextDue(out.due, out.rep === "mensual" || out.rep === "semanal" ? "diaria" : out.rep);
      // weekdays-only never starts on a weekend
      if (out.rep === "laborables") { let d = parseYmd(out.due); while (d.getDay() === 0 || d.getDay() === 6) d = addDays(d, 1); out.due = ymd(d); }
    }
    out.title = t.replace(/\s+/g, " ").trim().replace(/^./, (c) => c.toUpperCase());
    return out;
  }

  // ---------- derived ----------
  const listOf = (id) => lists.find((l) => l.id === id);
  const listColor = (id) => (listOf(id) || {}).color || "var(--line-2)";
  const isScheduled = (h, dstr) => !h.days || !h.days.length || h.days.includes(parseYmd(dstr).getDay());
  const diaH = (x) => (x ? ymd(new Date(x)) : "");
  const doneOn = (h, dstr) => !!(h.log && h.log[dstr]);
  function streak(h) {
    let n = 0, d = new Date(); const t = today();
    if (!doneOn(h, t)) d = addDays(d, -1);
    for (let i = 0; i < 400; i++) {
      const s = ymd(d);
      // days before the habit was created only count when they were marked (filled in afterwards)
      if (h.created && s < h.created.slice(0, 10) && !doneOn(h, s)) break;
      if (isScheduled(h, s)) { if (doneOn(h, s)) n++; else break; }
      d = addDays(d, -1);
    }
    return n;
  }
  // a payment (has an amount) or an event (dated, with start and end) lives in Pagos / Agenda only:
  // it never shows up in the lists, in "Sin lista", or in the task counts
  const isPago = (x) => false; // sección Pagos eliminada: los pagos guardados se muestran como tareas normales
  const isEvento = (x) => !isPago(x) && !!x.due && !!x.time && (x.kind === "evento" || (!x.kind && !x.list && !!x.end));
  const isTodo = (x) => !isPago(x) && !isEvento(x);
  function todayStats() {
    const t = today();
    const due = tasks.filter((x) => isTodo(x) && x.due && x.due <= t && (!x.done || diaH(x.doneAt) === t));
    const hs = habits.filter((h) => isScheduled(h, t));
    const tDone = due.filter((x) => x.done).length, hDone = hs.filter((h) => doneOn(h, t)).length;
    const total = due.length + hs.length, done = tDone + hDone;
    return { due, hs, tDone, hDone, total, done, pct: total ? Math.round((done / total) * 100) : 0, focus: focusLog[t] || 0 };
  }
  const sortTasks = (a, b) => (a.done - b.done) || ((b.urg ? 1 : 0) - (a.urg ? 1 : 0)) || ((b.prio ? 1 : 0) - (a.prio ? 1 : 0)) || (a.due || "9999").localeCompare(b.due || "9999") || (a.time || "99").localeCompare(b.time || "99") || (a.created || 0) - (b.created || 0);

  // ---------- render pieces ----------
  function taskRow(x, noDia) {
    noDia = noDia === true;
    const t = today(), L = listOf(x.list);
    const late = !x.done && x.due && x.due < t;
    const subsDone = (x.sub || []).filter((s) => s.d).length;
    const meta = [
      x.due && !(noDia && !late) ? `<span class="${late ? "late" : ""}">${late ? "Era para " + esc(nice(x.due)).toLowerCase() : esc(nice(x.due))}</span>` : "",
      L ? `<span class="tag" style="--lc:${L.color}"><i></i>${esc(L.name)}</span>` : "",
      x.urg && !x.done ? `<span class="urg-tag">Urgente</span>` : "",
      x.rep ? `<span>🔁 ${esc(REP_LABEL[x.rep])}${x.rep === "mensual" && x.rday ? " · día " + x.rday : ""}</span>` : "",
      x.dur && !x.time ? `<span>⏱ ${esc(durTxt(x.dur))}</span>` : "",
      x.fmin ? `<span>🎯 ${esc(durTxt(x.fmin))} de foco</span>` : "",
      x.notes ? `<span>📝</span>` : "",
      x.foto ? `<span>📷 Foto</span>` : "",
      x.monto ? `<span class="money${x.done ? " paid" : ""}">💰 ${esc(money(x.monto, x.moneda))}${x.done ? " · pagado" : ""}</span>` : "",
    ].filter(Boolean).join("");
    return `<div class="task${x.done ? " done" : ""}${x.prio ? " prio" : ""}${x.urg && !x.done ? " urg" : ""}${late ? " late" : ""}" data-task="${esc(x.id)}"${view === "agenda" && !x.done ? ' draggable="true"' : ""} style="--lc:${L ? L.color : "var(--mint)"}">
      <button class="check" type="button" data-toggle="${esc(x.id)}" aria-label="${x.done ? "Marcar como pendiente" : "Completar"}: ${esc(x.title)}">${svgI("check", 3)}</button>
      <button class="t-body" type="button" data-edit="${esc(x.id)}"><span class="t-title">${esc(x.title)}</span>${meta ? `<span class="t-meta">${meta}</span>` : ""}</button>${x.time ? `<span class="t-hr">${esc(x.time)}${x.end ? `<small>${esc(x.end)}</small>` : ""}</span>` : ""}
      <button class="star" type="button" data-prio="${esc(x.id)}" aria-label="Prioridad">${svgI("star", 1.8)}</button>${(x.sub || []).length && !x.done ? pasosH(x, subsDone) : ""}</div>`;
  }
  /* Los pasos de una tarea grande: cuánto llevas y el que sigue, que se marca desde ahí mismo. */
  function pasosH(x, n) {
    const i = x.sub.findIndex((s) => !s.d), N = x.sub.length;
    return `<div class="pasos"><p><i role="img" aria-label="${n} de ${N} pasos"><u style="width:${Math.round(n / N * 100)}%"></u></i><small>${n} de ${N} pasos</small></p>${i >= 0 ? `<button type="button" data-sp="${esc(x.id)}" data-i="${i}" aria-label="Marcar paso: ${esc(x.sub[i].t)}"><i></i><span>${esc(x.sub[i].t)}</span></button>` : `<button type="button" class="fin_" data-toggle="${esc(x.id)}"><i>${svgI("check", 3)}</i><span>Pasos listos. Marcar tarea hecha</span></button>`}</div>`;
  }
  function taskBlock(title, arr, cls = "", key = "") {
    if (!arr.length) return "";
    return `<section class="tasks"><h3 class="${cls}">${title}<span class="n">${arr.length}</span></h3>${arr.map(taskRow).join("")}</section>`;
  }
  // today's tasks with a "now" marker between what already passed and what's next
  function todayBlock(arr) {
    const nowHM = `${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`;
    let html = "", placed = false;
    const timed = arr.filter((x) => x.time && !x.done).sort((a, b) => a.time.localeCompare(b.time));
    const rest = arr.filter((x) => !(x.time && !x.done));
    for (const x of timed) {
      if (!placed && x.time > nowHM) { html += `<div class="now-line"><span>Ahora · ${nowHM}</span></div>`; placed = true; }
      html += taskRow(x);
    }
    if (timed.length && !placed) html += `<div class="now-line"><span>Ahora · ${nowHM}</span></div>`;
    html += rest.sort(sortTasks).map(taskRow).join("");
    return `<section class="tasks"><h3>Para hoy<span class="n">${arr.length}</span></h3>${html}</section>`;
  }
  function habitBubble(h) {
    const t = today(), on = doneOn(h, t), s = streak(h);
    return `<button class="hab-bub${on ? " on" : ""}" type="button" data-hab="${esc(h.id)}" data-day="${t}" style="--hc:${h.color}" aria-pressed="${on}"><span class="c">${esc(h.emoji)}</span><span>${esc(h.name)}</span><small>${s ? `${s} ${s === 1 ? "día" : "días"}` : "&nbsp;"}</small></button>`;
  }
  function ringSvg(pct, r = 40) {
    const c = 2 * Math.PI * r;
    return `<svg viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="${r}"/><circle class="val" cx="50" cy="50" r="${r}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - pct / 100)).toFixed(1)}"/></svg>`;
  }

  // everything important today in one line of chips, each one opens where it is handled
  function glance() {
    const t = today(), nowM = new Date().getHours() * 60 + new Date().getMinutes(), out = [];
    const late = tasks.filter((x) => isTodo(x) && !x.done && x.due && x.due < t).length;
    if (late) out.push(`<button type="button" class="gl bad" data-jump="late"><b>${late}</b> atrasada${late === 1 ? "" : "s"}</button>`);
    const ev = eventsOn(t).filter((e) => !e.done), cur = ev.find((e) => e.s <= nowM && e.e > nowM), nx = ev.find((e) => e.s > nowM);
    if (cur) out.push(`<button type="button" class="gl live" data-goag="dia"><i></i>Ahora: <b>${esc(cur.title)}</b></button>`);
    if (nx) out.push(`<button type="button" class="gl" data-goag="dia">Luego: <b>${fromMin(nx.s)} ${esc(nx.title)}</b></button>`);
    const clash = ev.filter((e) => e.cols > 1 && e.e > nowM).length;
    if (clash) out.push(`<button type="button" class="gl warn" data-goag="dia">⚠ <b>${clash}</b> se cruzan</button>`);
    const hp = habits.filter((h) => isScheduled(h, t) && !doneOn(h, t)).length;
    if (hp) out.push(`<button type="button" class="gl" data-jump="habits">● <b>${hp}</b> hábito${hp === 1 ? "" : "s"} por hacer</button>`);
    const wk = ymd(addDays(new Date(), 7)), pay = tasks.filter((x) => x.monto && !x.done && x.due && x.due <= wk), sum = {};
    for (const x of pay) sum[x.moneda] = (sum[x.moneda] || 0) + x.monto;
    if (false && pay.length) out.push(`<button type="button" class="gl money" data-pagos="1">💰 <b>${pay.length}</b> pago${pay.length === 1 ? "" : "s"} en 7 días</button>`);
    const d1 = upcomingDias(2, 1); for (const x of d1) out.push(`<button type="button" class="gl" data-dia="${esc(x.id)}">${KIND[x.kind] ? KIND[x.kind][0] : "⭐"} ${daysTo(x.on) ? "Mañana" : "Hoy"}: <b>${esc(x.title)}</b></button>`);
    const f = focusLog[t] || 0; if (f) out.push(`<button type="button" class="gl" data-focus="1">🎯 <b>${durTxt(f)}</b> de foco</button>`);
    return out.length ? `<div class="glance" role="list" aria-label="Hoy de un vistazo">${out.join("")}</div>` : "";
  }
  // ---------- views ----------
  const diaTxt = (k) => { const n = daysTo(k), d = parseYmd(k); return n === 0 ? "Hoy" : n === 1 ? "Mañana" : `${cap1(DAYS[d.getDay()])} ${d.getDate()}${d.getMonth() !== new Date().getMonth() ? " de " + MONTHS[d.getMonth()] : ""}`; };
  const porRecordar = () => tasks.filter((x) => !x.done && x.due && !isEvento(x)).sort((a, b) => a.due.localeCompare(b.due) || (a.time || "99").localeCompare(b.time || "99") || sortTasks(a, b));
  const nowMin = () => new Date().getHours() * 60 + new Date().getMinutes();
  const porGrupo = (A, g, row) => { let u = null; return A.map((x) => { const k = g(x), h = k !== u ? `<h4 class="gr${k === "Atrasados" ? " tarde" : ""}">${k}${k === "Atrasados" && view === "hoy" ? '<button type="button" class="gr-p" data-traer="1">Pasar a hoy</button>' : ""}</h4>` : ""; u = k; return h + row(x); }).join(""); };
  function misAvisos() {
    const t = today(), R = porRecordar().filter((x) => !x.monto || x.due <= t);   /* lo que cuesta plata sale en Hoy recién ese día */
    return `<section class="blo" id="secAvisos"><h3>Recordatorios${R.length ? `<span class="n">${R.length}</span>` : ""}<button class="lnk" type="button" data-newrec="1">+ Nuevo</button></h3>
      <div class="caja">${porGrupo(R.slice(0, 5), (x) => x.due < t ? "Atrasados" : diaTxt(x.due), (x) => taskRow(x, x.due >= t)) || `<p class="vac">No tienes nada por recordar.</p>`}
      ${R.length > 5 ? `<button class="pie" type="button" data-view="avisos">Ver los ${R.length}</button>` : ""}</div></section>`;
  }
  const listaCard = (L) => {
    const mine = tasks.filter((x) => x.list === L.id && isTodo(x)), P = mine.filter((x) => !x.done).sort(sortTasks), done = mine.length - P.length;
    return `<button class="lcard" type="button" data-openlist="${esc(L.id)}" style="--lc:${L.color}"><span class="e">${esc(L.emoji)}</span><span class="lc-t"><b>${esc(L.name)}</b><small>${P.length ? `${P.length} pendiente${P.length === 1 ? "" : "s"}` : mine.length ? "Todo hecho" : "Vacía"}</small></span><span class="lc-p">${P.length ? P.slice(0, 2).map((x) => `<i>${esc(x.title)}</i>`).join("") : `<i class="z">${mine.length ? "Sin pendientes" : "Toca para agregar"}</i>`}</span><span class="lbar"><i style="width:${mine.length ? Math.round((done / mine.length) * 100) : 0}%"></i></span></button>`;
  };
  function misListas() {
    const con = (L) => tasks.filter((x) => x.list === L.id && isTodo(x) && !x.done).length, A = [...lists].sort((a, b) => !!con(b) - !!con(a)).slice(0, 4);
    return `<section class="blo" id="secListas"><h3>Mis listas${lists.length ? `<span class="n">${lists.length}</span>` : ""}<button class="lnk" type="button" ${lists.length > 4 ? `data-view="listas">Ver todas` : `data-newlist="1">+ Nueva`}</button></h3>
      ${A.length ? `<div class="list-grid">${A.map(listaCard).join("")}</div>` : `<div class="caja"><p class="vac">Crea tu primera lista: trabajo, casa, compras.</p></div>`}</section>`;
  }
  const agFila = (e, k, nx) => { const m = nowMin(), hoy = k === today(), ya = hoy && e.s <= m && e.e > m;
    return `<button type="button" class="sch${ya ? " now" : ""}" ${e.kind === "b" ? `data-blk="${esc(e.id)}" data-bday="${k}"` : `data-edit="${esc(e.id)}"`} style="--ec:${e.color}"><span class="sch-t"><b>${fromMin(e.s)}</b>${e.open ? "" : `<small>${e.endTxt || fromMin(e.e)}</small>`}</span><span class="sch-b"><b>${esc(e.title)}</b><small>${[ya ? `Ahora, quedan ${durTxt(e.e - m)}` : nx ? `En ${durTxt(e.s - m)}` : "", e.place || (e.kind === "b" ? "Horario fijo" : "")].filter(Boolean).map(esc).join(" · ")}</small></span></button>`; };
  function miAgenda() {
    const m = nowMin(), A = []; let nx = false;
    for (let i = 0; i < 21 && A.length < 6; i++) { const k = ymd(addDays(new Date(), i));
      for (const x of upcomingDias(20, 21).filter((x) => x.on === k)) A.push({ k, h: `<button type="button" class="sch dia" data-dia="${esc(x.id)}"><span class="sch-t"><b>${KIND[x.kind] ? KIND[x.kind][0] : "⭐"}</b></span><span class="sch-b"><b>${esc(x.title)}</b><small>Todo el día</small></span></button>` });
      for (const e of eventsOn(k)) { const x = e.kind === "t" ? tasks.find((y) => y.id === e.id) : null; if (e.done || (e.kind === "t" ? !x || !isEvento(x) : i > 1) || (!i && e.e <= m)) continue; const p = !i && !nx && e.s > m; if (p) nx = true; A.push({ k, h: agFila(e, k, p) }); } }
    return `<section class="blo" id="secAgenda"><h3>Agenda<button class="lnk" type="button" data-newev="1">+ Agendar</button></h3>
      <div class="caja">${porGrupo(A.slice(0, 6), (x) => diaTxt(x.k), (x) => x.h) || `<p class="vac">No tienes nada agendado en las próximas 3 semanas.</p>`}
      <button class="pie" type="button" data-goag="dia">Ver toda la agenda</button></div></section>`;
  }
  function viewAvisos() {
    const R = porRecordar(), t = today(), g = (x) => { const k = daysTo(x.due); return x.due < t ? "Atrasados" : k === 0 ? "Hoy" : k === 1 ? "Mañana" : k < 7 ? "Esta semana" : "Más adelante"; }, sf = tasks.filter((x) => isTodo(x) && !x.done && !x.due && x.prio).sort(sortTasks);
    return `<div class="view"><div class="lhead"><h2>Recordatorios</h2><button class="btn primary chico" type="button" data-newrec="1">+ Nuevo</button></div>
      ${notifOn ? "" : `<button class="caja fila" type="button" data-more="notif"><span class="mi">${svgI("bell")}</span><span><b>Activa los avisos</b><small>Te llegan aunque MANDO esté cerrada</small></span>${svgI("right")}</button>`}
      ${["Atrasados", "Hoy", "Mañana", "Esta semana", "Más adelante"].map((k) => { const A = R.filter((x) => g(x) === k); return A.length ? `<section class="blo"><h3 class="${k === "Atrasados" ? "late" : ""}">${k}<span class="n">${A.length}</span></h3><div class="caja">${A.map((x) => taskRow(x, k === "Hoy" || k === "Mañana")).join("")}</div></section>` : ""; }).join("")}
      ${sf.length ? `<section class="blo"><h3>Importantes sin fecha<span class="n">${sf.length}</span></h3><div class="caja">${sf.map((x) => taskRow(x)).join("")}</div></section>` : ""}
      ${R.length + sf.length ? "" : `<div class="caja"><p class="vac">No tienes nada por recordar. Crea uno y dime cuándo te aviso.</p></div>`}</div>`;
  }

  function avisoSheet() {
    const H = new Date(), en1 = new Date(Math.ceil((H.getTime() + 36e5) / 3e5) * 3e5), hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`, man = ymd(addDays(H, 1)), lu = ymd(addDays(H, ((8 - H.getDay()) % 7) || 7));
    const C = [["En 1 hora", ymd(en1), hm(en1)], ...(H.getHours() < 18 ? [["Hoy 6 pm", today(), "18:00"]] : []), ["Mañana 9 am", man, "09:00"], ...(lu !== man ? [["Lunes 9 am", lu, "09:00"]] : [])];
    openSheet("Nuevo recordatorio", `<div class="field"><label for="rcT">Qué te recuerdo</label><input class="in" id="rcT" placeholder="Ej: Llamar al contador"></div>
      <div class="field"><span class="lbl">Cuándo</span>${segBtns("rcc", C.map((c, i) => [String(i), c[0]]), "0")}<div class="row2" style="margin-top:8px"><input class="in" id="rcD" type="date" aria-label="Día"><input class="in" id="rcH" type="time" aria-label="Hora"></div></div>
      <div class="field"><span class="lbl">Avisarme</span>${segBtns("rcm", REMIND.filter((r) => r[0] !== "-1"), "0")}</div>
      <div class="field"><span class="lbl">Repetir</span>${segBtns("rcr", [["", "No"], ["diaria", "Cada día"], ["semanal", "Cada semana"], ["mensual", "Cada mes"]], "")}</div>
      ${lists.length ? `<div class="field"><span class="lbl">Lista</span>${segBtns("rcl", [["", "Ninguna"], ...lists.map((L) => [L.id, esc(L.name)])], "")}</div>` : ""}
      <div class="actions"><button class="btn" type="button" id="rcN">Cancelar</button><button class="btn primary" type="button" id="rcOk">Guardar</button></div>`, () => {
      const root = $("sheetBody"), pon = (c) => { $("rcD").value = c[1]; $("rcH").value = c[2]; }; pon(C[0]);
      bindSeg(root, "rcc", false, (v) => pon(C[+v])); for (const k of ["rcm", "rcr", "rcl"]) bindSeg(root, k, false, () => {});
      for (const k of ["rcD", "rcH"]) $(k).addEventListener("input", () => root.querySelectorAll('[data-seg="rcc"] button').forEach((b) => b.setAttribute("aria-pressed", "false")));
      $("rcN").onclick = closeSheet; $("rcT").focus();
      const ok = async () => {
        const title = $("rcT").value.trim(), due = $("rcD").value, time = $("rcH").value || null; if (!title) { $("rcT").focus(); return toast("Escribe qué te recuerdo."); } if (!due) { $("rcD").focus(); return toast("Elige el día."); } if (!time) { $("rcH").focus(); return toast("Elige la hora para poder avisarte."); }
        if (time && parseYmd(due).getTime() + toMin(time) * 6e4 <= Date.now() || due < today()) return toast("Esa hora ya pasó. Elige otra.");
        const x = { id: uid("t"), title: cap1(title), kind: "", list: lists.length ? segVal(root, "rcl") || null : null, due, time, end: null, place: "", remind: +(segVal(root, "rcm") || 0), prio: false, rep: segVal(root, "rcr") || "", rday: segVal(root, "rcr") === "mensual" ? parseYmd(due).getDate() : null, done: false, created: Date.now(), notes: "", sub: [] };
        closeSheet(); await store.setTask(x); buzz(12); if (!notifOn) await setReminders(true); toast(`Te lo recuerdo: ${diaTxt(due).toLowerCase()} a las ${time}${notifPerm() === "denied" ? ". Tus notificaciones están bloqueadas: solo lo verás dentro de MANDO" : ""}`);
      };
      $("rcOk").onclick = ok; $("rcT").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); ok(); } });
    });
  }
  $("main").addEventListener("click", (e) => { if (e.target.closest("[data-newrec]")) avisoSheet(); });
  $("main").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-sp]"); if (!b) return; const x = tasks.find((y) => y.id === b.dataset.sp), i = +b.dataset.i; if (!x || !x.sub[i] || x.sub[i].d) return;
    buzz(8); const pon = async (d) => { const y = tasks.find((z) => z.id === x.id); if (y) await store.setTask({ ...y, sub: y.sub.map((s, k) => (k === i ? { ...s, d } : s)) }); }; await pon(true); toast(`Paso listo: ${x.sub[i].t}`, () => pon(false));
  });

  const atrasadas = () => tasks.filter((x) => isTodo(x) && !x.done && x.due && x.due < today());
  // en la tarjeta del reloj: lo de ahora o lo que sigue, con su botón
  function ahoraS() {
    const m = nowMin(), E = eventsOn(today()).filter((e) => !e.done && (e.e > m || e.s > m)), c = E.filter((e) => e.s <= m).pop(), e = c || E.find((x) => x.s > m); if (!e) return "";
    const x = e.kind === "t" ? tasks.find((y) => y.id === e.id) : null;
    return `<div class="ahs" id="ahoraS"><button type="button" class="ahs-t" ${e.kind === "b" ? `data-blk="${esc(e.id)}" data-bday="${today()}"` : `data-edit="${esc(e.id)}"`}><b>${esc(e.title)}</b><small>${c ? (e.open ? `Ahora, desde las ${fromMin(e.s)}` : `Ahora, te quedan ${durTxt(e.e - m)}`) : `Sigue a las ${fromMin(e.s)}, en ${durTxt(e.s - m)}`}</small></button>${x && isTodo(x) ? `<button type="button" data-toggle="${esc(x.id)}" aria-label="Marcar hecha: ${esc(x.title)}">${svgI("check", 2.6)}</button>` : ""}<button type="button" class="ahs-f" data-enfoca="${x ? esc(x.id) : "0"}" aria-label="${timer.running ? "Ver mi foco" : "Empezar foco"}">${svgI("timer", 2)}</button></div>`;
  }
  /* Cuatro acciones redondas, como en Dinero. */
  const a4 = (L) => `<div class="a4">${L.map(([k, v, i, n]) => `<button type="button" ${k ? `${k}="${v}"` : `data-haz="tarea"`}><i>${svgI(i, 1.9)}</i>${n}</button>`).join("")}</div>`;
  /* La tarjeta del día: el reloj es la primera cara; las otras las pone MANDO. */
  function cabezaH() {
    const S = todayStats(), d = new Date();
    const pending = S.due.filter((x) => !x.done).length, hPending = S.hs.length - S.hDone;
    const msg = !S.total ? "Día libre. Agrega una tarea o un hábito para empezar."
      : S.pct === 100 ? "¡Todo listo por hoy! Gran trabajo. 🎉"
      : `Te ${pending + hPending === 1 ? "queda" : "quedan"} ${pending ? `${pending} tarea${pending === 1 ? "" : "s"}` : ""}${pending && hPending ? " y " : ""}${hPending ? `${hPending} hábito${hPending === 1 ? "" : "s"}` : ""}.`;
    const reloj = `<span class="date">${cap1(DAYS[d.getDay()])} ${d.getDate()} de ${MONTHS[d.getMonth()]}</span><b class="or-clock" id="orClock">${clockTxt()}</b><span class="msg">${esc(msg)}</span>
        <div class="pills"><span class="pill t">✓ ${S.tDone}/${S.due.length} tareas</span><span class="pill h">● ${S.hDone}/${S.hs.length} hábitos</span>${S.focus ? `<span class="pill f">⏱ ${S.focus} min foco</span>` : ""}</div>`; return window.parent.NIDO.caraHoy ? window.parent.NIDO.caraHoy(reloj) : reloj;
  }
  function viewHoy() {
    const S = todayStats(), t = today(), d = new Date();
    return `<div class="view"><div class="hoy-a">
      <div class="dayhead orbit" style="--sol:${Math.max(6, Math.min(94, (d.getHours() + d.getMinutes() / 60 - 6) / 18 * 100)).toFixed(0)}%" data-tod="${new Date().getHours() < 6 || new Date().getHours() >= 19 ? "night" : new Date().getHours() < 12 ? "morning" : "afternoon"}"><div class="ring" title="Avance de hoy">${ringSvg(S.pct)}<div class="pct"><span><span class="pn">${S.pct}</span>%</span><small>de hoy</small></div></div>
        <div class="dayinfo" data-gira="1">${cabezaH()}</div>${a4([["", "task", "check", "Tarea"], ["data-newev", "1", "agenda", "Evento"], ["data-newhab", "1", "habitos", "Hábito"], ["data-focus", "1", "timer", "Foco"]])}<section class="ava"><p><span>Avance de hoy</span><b>${S.pct}<small>%</small></b></p><i style="--p:${S.pct}%"></i>${ribbon(t)}</section>${ahoraS()}</div>
      ${window.parent.NIDO.domingo?.() || ""}
      ${plazos()}
      ${misAvisos()}
      <div id="retos">${window.parent.NIDO.retosH()}</div>
      ${misListas()}
      </div><div class="hoy-b">
      ${miAgenda()}
      ${topCard()}
      ${habits.length ? `<section style="display:grid;gap:10px" id="secHabits"><h3>Hábitos de hoy</h3>${S.hs.length ? `<div class="hab-strip">${S.hs.map(habitBubble).join("")}</div>` : `<p class="muted" style="margin:0;font-size:13.5px">Hoy no toca ningún hábito. Descansa 😌</p>`}</section>`
        : `<section class="card"><h3>Empieza un hábito</h3><p class="muted" style="margin:8px 0 10px;font-size:14px">Toca uno para agregarlo, o crea el tuyo.</p><div class="seg">${[["💧", "Tomar agua"], ["📖", "Leer 20 min"], ["🏃", "Ejercicio"], ["🧘", "Meditar"], ["📵", "Sin celular antes de dormir"]].map(([e, n]) => `<button type="button" data-quickhab="${esc(e)}|${esc(n)}">${e} ${esc(n)}</button>`).join("")}<button type="button" data-newhab="1">+ Otro</button></div></section>`}
      ${moodRow()}
      <div class="duo"><button class="focus-card" type="button" data-focus="1"><span class="fi">${svgI("timer")}</span><span><b>Modo foco</b><small>${S.focus ? `Hoy llevas ${S.focus} min concentrado` : "25 minutos sin distracciones"}</small></span><span class="go">Empezar</span></button><button class="pick-btn" type="button" data-pick="1"><span class="dice">🎲</span>Elige por mí</button></div>
    </div></div>`;
  }
  function viewListas() {
    if (openList && String(openList).startsWith("@")) openList = null;
    if (openList) {
      const L = listOf(openList);
      if (!L) { openList = null; return viewListas(); }
      const mine = tasks.filter((x) => x.list === L.id && isTodo(x)).sort(sortTasks);
      const pend = mine.filter((x) => !x.done), done = mine.filter((x) => x.done);
      const sd = showDone[L.id], bm = boardMode(L.id), pct = mine.length ? Math.round((done.length / mine.length) * 100) : 0, c = 2 * Math.PI * 15;
      if (bm) return `<div class="view" style="--lc:${L.color}"><button class="back" type="button" data-back="1">${svgI("left")} Listas</button>
        <div class="lhead"><span class="e">${esc(L.emoji)}</span><h2>${esc(L.name)}</h2><span class="lring" title="${pct}% hecho"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" class="trk"/><circle cx="18" cy="18" r="15" class="val" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - pct / 100)).toFixed(1)}"/></svg><b>${pct}%</b></span><button class="icon-btn more on" type="button" data-boardtoggle="${esc(L.id)}" aria-label="Vista lista" title="Ver como lista">${svgI("listas", 1.9)}</button><button class="icon-btn more" type="button" data-editlist="${esc(L.id)}" aria-label="Editar lista">${svgI("more", 2.4)}</button></div>
        ${boardHtml(mine)}</div>`;
      return `<div class="view" style="--lc:${L.color}">
        <button class="back" type="button" data-back="1">${svgI("left")} Listas</button>
        <div class="lhead"><span class="e">${esc(L.emoji)}</span><h2>${esc(L.name)}</h2><span class="lring" title="${pct}% hecho"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" class="trk"/><circle cx="18" cy="18" r="15" class="val" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - pct / 100)).toFixed(1)}"/></svg><b>${pct}%</b></span><button class="icon-btn more" type="button" data-boardtoggle="${esc(L.id)}" aria-label="Vista tablero" title="Ver como tablero">${svgI("board", 1.9)}</button><button class="icon-btn more" type="button" data-editlist="${esc(L.id)}" aria-label="Editar lista">${svgI("more")}</button></div>
        ${pend.length ? `<section class="tasks">${pend.map(taskRow).join("")}</section>` : `<section class="card empty">Lista vacía. Escribe abajo y se agrega a <b>${esc(L.name)}</b>.</section>`}
        ${done.length ? `<button class="done-toggle" type="button" data-showdone="${esc(L.id)}">${sd ? "▾" : "▸"} Hechas (${done.length})</button>${sd ? `<section class="tasks">${done.map(taskRow).join("")}</section><button class="done-toggle" type="button" data-cleardone="${esc(L.id)}" style="color:var(--red)">Borrar las hechas</button>` : ""}` : ""}
      </div>`;
    }
    return `<div class="view"><div class="lhead"><h2>Listas</h2><button class="btn primary chico" type="button" data-newlist="1">+ Nueva</button></div>
      <div class="list-grid">${lists.map(listaCard).join("")}<button class="lcard add" type="button" data-newlist="1">+ Nueva lista</button></div>
    ${(() => { const loose = tasks.filter((x) => !x.list && !x.done && isTodo(x)).sort(sortTasks); return loose.length ? taskBlock("Sin lista", loose) : ""; })()}
    </div>`;
  }
  function weekRow(h) {
    const t = today(); const start = addDays(new Date(), -6);
    return `<div class="week">${Array.from({ length: 7 }, (_, i) => {
      const d = addDays(start, i), s = ymd(d), sch = isScheduled(h, s), on = doneOn(h, s);
      return `<button class="wd${on ? " on" : ""}${!sch ? " off" : ""}${s === t ? " today" : ""}" type="button" data-hab="${esc(h.id)}" data-day="${s}" aria-label="${DAYS[d.getDay()]} ${d.getDate()}: ${on ? "hecho" : "pendiente"}"><span>${DAY1[d.getDay()]}</span><i>${on ? "✓" : d.getDate()}</i></button>`;
    }).join("")}</div>`;
  }
  function viewHabitos() {
    if (!habits.length) return `<div class="view"><div class="sec-head"><span class="sec-ic">${svgI("habitos")}</span><div><h2>Hábitos</h2><small>Pequeñas acciones de cada día. Marca y mira crecer tu racha 🔥</small></div></div><section class="card empty">Los hábitos se construyen día a día. Crea el primero y marca cada vez que lo cumplas: verás tu racha 🔥 crecer.<div class="seg" style="justify-content:center;margin-top:14px">${[["💧", "Tomar agua"], ["📖", "Leer 20 min"], ["🏃", "Ejercicio"], ["🧘", "Meditar"]].map(([e, n]) => `<button type="button" data-quickhab="${esc(e)}|${esc(n)}">${e} ${esc(n)}</button>`).join("")}<button type="button" data-newhab="1">+ Crear</button></div></section></div>`;
    return `<div class="view"><div class="lhead"><h2>Hábitos</h2><button class="icon-btn more" type="button" data-newhab="1" aria-label="Nuevo hábito" style="font-size:22px;font-weight:900">+</button></div>
      <div class="hab-list">${habits.map((h) => {
        const s = streak(h), freq = !h.days || h.days.length === 7 || !h.days.length ? "Todos los días" : WEEK_ORDER.filter((d) => h.days.includes(d)).map((d) => DAY1[d]).join(" · ");
        let tot = 0, ok = 0; for (let i = 0; i < 30; i++) { const s2 = ymd(addDays(new Date(), -i)); if (h.created && s2 < h.created) break; if (isScheduled(h, s2)) { tot++; if (doneOn(h, s2)) ok++; } }
        return `<div class="hab-row" style="--hc:${h.color}"><div class="hab-top"><span class="hab-ic">${esc(h.emoji)}</span><button class="hab-name" type="button" data-habdetail="${esc(h.id)}"><b>${esc(h.name)}</b><small>${esc(freq)}${tot ? ` · ${Math.round((ok / tot) * 100)}% este mes` : ""}</small></button><span class="streak${s ? "" : " zero"}">${s ? `${s} ${s === 1 ? "día" : "días"}` : "sin racha"}</span></div>${weekRow(h)}</div>`;
      }).join("")}</div></div>`;
  }



  // ======================= rediseño: órbita del día, cinta horaria, huecos y Top 3 =======================
  const clockTxt = () => { const d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
  function dayLoad(ev) {
    const segs = ev.filter((e) => !e.done).map((e) => [Math.max(e.s, 420), Math.min(e.e, 1320)]).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
    let busy = 0, cur = null; for (const [a, b] of segs) { if (!cur || a > cur[1]) { if (cur) busy += cur[1] - cur[0]; cur = [a, b]; } else cur[1] = Math.max(cur[1], b); } if (cur) busy += cur[1] - cur[0];
    const pct = Math.round((busy / 900) * 100);
    return { busy, pct, label: pct < 25 ? "Día ligero" : pct < 55 ? "Día equilibrado" : pct < 80 ? "Día cargado" : "Día a tope" };
  }
  function freeGaps(dstr, ev) {
    const isT = dstr === today(), nowM = new Date().getHours() * 60 + new Date().getMinutes();
    let cur = Math.max(420, isT ? Math.ceil(nowM / 15) * 15 : 420); const out = [];
    for (const e of ev.filter((e) => !e.done).sort((a, b) => a.s - b.s)) { if (e.e <= cur) continue; if (e.s - cur >= 30) out.push([cur, Math.min(e.s, 1320)]); cur = Math.max(cur, e.e); if (cur >= 1320) break; }
    if (1320 - cur >= 30) out.push([cur, 1320]);
    return out.filter(([a, b]) => b - a >= 30);
  }
  /* El recorrido del sol de hoy: sube, baja y marca dónde vas. */
  function ribbon(dstr) {
    const ev = eventsOn(dstr), nowM = new Date().getHours() * 60 + new Date().getMinutes();
    const A = Math.min(360, ...ev.map((e) => Math.floor(e.s / 60) * 60)), B = Math.max(1440, ...ev.map((e) => e.e)), span = B - A, X = (m) => (((m - A) / span) * 100).toFixed(2);
    const marks = []; for (let h = Math.ceil(A / 180) * 3; h * 60 <= B; h += 3) if (h < 24) marks.push(h);
    const gaps = freeGaps(dstr, ev), L = dayLoad(ev);
    return `<div class="rib-wrap"><div class="rib-h"><b>Tu día en una línea</b><span class="load l${Math.min(3, Math.floor(L.pct / 25))}"><i style="width:${Math.min(100, L.pct)}%"></i></span><em>${L.label}</em></div>
      <div class="ribbon" data-franja="${A}|${span}|${dstr}">${marks.map((h) => `<span class="rb-m" style="left:${X(h * 60)}%"><i>${h}h</i></span>`).join("")}
      ${ev.map((e) => `<button type="button" class="rb-ev${((e.e - e.s) / span) * ((Math.min(innerWidth, 1240) - (innerWidth >= 960 ? 420 : 80))) < 46 ? " tiny" : ""}${e.done ? " done" : ""}${e.e <= nowM && dstr === today() ? " past" : ""}" style="left:${X(e.s)}%;width:${Math.max(1.4, (((e.e - e.s) / span) * 100)).toFixed(2)}%;--ec:${e.color};top:${e.cols > 1 ? 6 + (e.col * 30) / e.cols : 6}px;height:${e.cols > 1 ? 30 / e.cols - 2 : 30}px" ${e.kind === "b" ? `data-blk="${esc(e.id)}"` : `data-ev="${esc(e.id)}"`} title="${fromMin(e.s)}–${fromMin(e.e)} ${esc(e.title)}"><span>${esc(e.title)}</span></button>`).join("")}
      ${dstr === today() && nowM >= A && nowM <= B ? `<span class="rb-now" style="left:${X(nowM)}%"></span>` : ""}</div><div class="rb-h">${marks.map((h) => `<i style="left:${X(h * 60)}%">${h}h</i>`).join("")}</div>
      ${gaps.length ? `<div class="gaps"><small>Huecos libres</small>${gaps.slice(0, 4).map(([a, b]) => `<button type="button" class="gap" data-gap="${fromMin(a)}|${fromMin(Math.min(b, a + 60))}|${dstr}">${fromMin(a)}–${fromMin(b)} <em>${durTxt(b - a)}</em></button>`).join("")}</div>` : ""}</div>`;
  }
  function topCard() {
    const t = today(), top = tasks.filter((x) => x.top === t && (!x.done || diaH(x.doneAt) === t)).slice(0, 3);
    if (!top.length) return `<button type="button" class="top3 empty" data-topsheet="1"><span class="t3-ic">${svgI("star")}</span><span><b>Lo esencial de hoy</b><small>Elige tus 3 prioridades y enfócate solo en eso</small></span><span class="go">Elegir</span></button>`;
    const dn = top.filter((x) => x.done).length;
    return `<section class="top3"><div class="t3-h"><b>🎯 Lo esencial de hoy</b><span>${dn}/${top.length}</span><button class="lnk" type="button" data-topsheet="1">Cambiar</button></div>
      ${top.map((x, i) => `<div class="t3-row${x.done ? " done" : ""}"><span class="t3-n">${i + 1}</span><button type="button" class="t3-t" data-edit="${esc(x.id)}">${esc(x.title)}${x.time ? ` <small>${x.time}</small>` : ""}</button><button type="button" class="check" data-toggle="${esc(x.id)}" aria-label="Completar">${svgI("check", 3)}</button></div>`).join("")}</section>`;
  }
  function topSheet() {
    const t = today(), w = ymd(addDays(new Date(), 3));
    const cand = tasks.filter((x) => !x.done && (x.top === t || !x.due || x.due <= w)).sort((a, b) => (b.top === t) - (a.top === t) || sortTasks(a, b)).slice(0, 30);
    openSheet("Lo esencial de hoy", `<p class="muted" style="margin:0 0 10px;font-size:13.5px">Marca hasta 3. Las verás en Hoy y se sincronizan con tus otros dispositivos.</p>
      <div class="t3-pick">${cand.map((x) => `<button type="button" class="t3-opt" data-toptoggle="${esc(x.id)}" aria-pressed="${x.top === t}"><span class="ck">${svgI("check", 3)}</span><span><b>${esc(x.title)}</b><small>${[x.due ? nice(x.due) : "Sin fecha", x.time || "", x.prio ? "★" : ""].filter(Boolean).join(" · ")}</small></span></button>`).join("") || `<div class="card empty">No tienes tareas pendientes.</div>`}</div>`, () => {
      $("sheetBody").querySelector(".t3-pick").onclick = async (e) => {
        const b = e.target.closest("[data-toptoggle]"); if (!b) return; const x = tasks.find((y) => y.id === b.dataset.toptoggle); if (!x) return;
        const on = x.top === t; if (!on && tasks.filter((y) => y.top === t && !y.done).length >= 3) return toast("Máximo 3: quita una primero");
        b.setAttribute("aria-pressed", String(!on)); buzz(8); await store.setTask({ ...x, top: on ? null : t });
      };
    });
  }
  setInterval(() => { const c = document.getElementById("orClock"); if (c) c.textContent = clockTxt(); const a = document.getElementById("ahoraS"); if (a && !a.contains(document.activeElement)) { const h = ahoraS(); if (a._h !== h) { if (h) { a.outerHTML = h; const n = document.getElementById("ahoraS"); if (n) n._h = h; } else a.remove(); } } }, 10000);
  // ======================= secciones, navegación y paleta =======================
  const SECTIONS = [["hoy", "Hoy"], ["agenda", "Agenda"], ["listas", "Listas"], ["avisos", "Recordatorios"], ["habitos", "Hábitos"], ["fechas", "Fechas"]];
  const SEC_KEYS = SECTIONS.map((x) => x[0]);
  function secPreview(k) {
    const t = today(), nowM = new Date().getHours() * 60 + new Date().getMinutes();
    if (k === "hoy") { const S = todayStats(); return S.total ? `${S.done}/${S.total} listo` : "Día libre"; }
    if (k === "agenda") { const e = eventsOn(t).find((x) => x.e > nowM && !x.done); return e ? `${e.s <= nowM ? "Ahora" : fromMin(e.s)} · ${e.title}` : "Nada más hoy"; }
    if (k === "listas") { const n = tasks.filter((x) => isTodo(x) && !x.done).length; return n ? `${n} pendiente${n === 1 ? "" : "s"}` : "Todo al día"; }
    if (k === "avisos") { const n = porRecordar().length; return n ? `${n} por recordar` : "Nada pendiente"; }
    if (k === "habitos") { const hs = habits.filter((h) => isScheduled(h, t)); return hs.length ? `${hs.filter((h) => doneOn(h, t)).length}/${hs.length} hoy` : "Sin hábitos hoy"; }
    if (k === "pagos") { const P = pagosData(); return P.pend.length || P.late.length || P.nodate.length ? `${sumTxt(P.porPagar)} por pagar` : "Al día"; }
    if (k === "fechas") { const u = upcomingDias(1, 60)[0]; return u ? `${u.title} · ${whenTxt(daysTo(u.on)).toLowerCase()}` : "Sin fechas cerca"; }
    return "";
  }
  function pagoSheet() {
    openSheet("Nuevo pago", `
      <div class="field"><label for="pgT">Qué pagas</label><input class="in" id="pgT" placeholder="Ej: Luz, Internet, Netflix, Alquiler"></div>
      <div class="field"><span class="lbl">Monto</span><div class="row2"><input class="in" id="pgM" type="number" inputmode="decimal" step="0.01" min="0" placeholder="Ej: 120"><select class="in" id="pgMon"><option value="PEN">S/ soles</option><option value="USD">US$ dólares</option></select></div></div>
      <div class="field"><span class="lbl">Vence</span><div class="when-row"><button type="button" class="wq" data-wq="">Sin fecha</button><button type="button" class="wq" data-wq="${today()}">Hoy</button><button type="button" class="wq" data-wq="${ymd(addDays(new Date(), 1))}">Mañana</button><input class="in" type="date" id="pgD" value="${today()}" aria-label="Fecha"></div></div>
      <div class="field"><span class="lbl">¿Se repite?</span>${segBtns("pgr", [["mensual", "Cada mes"], ["", "Solo una vez"]], "mensual")}</div>
      <p class="muted" id="pgMsg" style="font-size:13px;margin:0">Te aviso un día antes.</p>
      <div class="actions"><button class="btn" type="button" id="pgCancel">Cancelar</button><button class="btn primary" type="button" id="pgSave">Guardar pago</button></div>`, () => {
      const root = $("sheetBody"); bindSeg(root, "pgr");
      const sync = () => { root.querySelectorAll("[data-wq]").forEach((b) => b.classList.toggle("on", b.dataset.wq === $("pgD").value)); const nd = !$("pgD").value; root.querySelector('[data-seg="pgr"]').closest(".field").hidden = nd; $("pgMsg").textContent = nd ? "Queda en Pagos, en “Sin fecha”, hasta que le pongas una." : "Te aviso un día antes."; };
      root.querySelector(".when-row").addEventListener("click", (e) => { const b = e.target.closest("[data-wq]"); if (b) { $("pgD").value = b.dataset.wq; sync(); buzz(6); } });
      $("pgD").addEventListener("change", sync); sync(); setTimeout(() => $("pgT").focus(), 300);
      $("pgCancel").onclick = closeSheet;
      $("pgSave").onclick = async () => {
        const title = $("pgT").value.trim(), m = parseFloat($("pgM").value), d = $("pgD").value;
        if (!title) { $("pgT").focus(); $("pgMsg").textContent = "Escribe qué pagas."; return; }
        if (!(m > 0)) { $("pgM").focus(); $("pgMsg").textContent = "Pon el monto."; return; }
        const x = { id: uid("t"), title: cap1(title), kind: "pago", list: null, monto: Math.round(m * 100) / 100, moneda: $("pgMon").value, due: d || null, time: null, end: null, place: "", remind: 1440, prio: false, rep: d ? segVal(root, "pgr") || "" : "", done: false, created: Date.now(), notes: "", sub: [] };
        await store.setTask(x); closeSheet(); buzz(12); toast(`Pago guardado: ${money(x.monto, x.moneda)} · ${d ? nice(d).toLowerCase() : "sin fecha"}`);
      };
    });
  }
  function viewPagos() {
    return `<div class="view sec-view"><div class="sec-head"><span class="sec-ic">${svgI("pagos")}</span><div><h2>Pagos</h2><small>Vencimientos y lo que te falta pagar este mes</small></div><button class="btn primary" type="button" data-newpago="1">+ Pago</button></div>${pagosParts()}</div>`;
  }
  function viewFechas() {
    const list = dias.map((x) => ({ ...x, on: nextOcc(x) })).sort((a, b) => a.on.localeCompare(b.on));
    const u = list.find((x) => x.kind !== "feriado") || list[0];
    return `<div class="view sec-view"><div class="sec-head"><span class="sec-ic">${svgI("fechas")}</span><div><h2>Fechas</h2><small>Cumpleaños, aniversarios, eventos y fechas que te importan</small></div></div>
      ${u ? `<div class="hero-date"><span class="hd-e">${KIND[u.kind] ? KIND[u.kind][0] : "⭐"}</span><div><small>Lo próximo</small><b>${esc(u.title)}</b><span>${parseYmd(u.on).getDate()} de ${MONTHS[parseYmd(u.on).getMonth()]}</span></div><div class="hd-n"><b>${daysTo(u.on)}</b><small>${daysTo(u.on) === 1 ? "día" : "días"}</small></div></div>` : ""}
      ${diasInner(list)}</div>`;
  }
  function sectionsSheet() {
    openSheet("Secciones", `<div class="sec-grid">${SECTIONS.map(([k, n]) => `<button type="button" class="sec-tile" data-view="${k}" data-sec="${k}"><span class="st-ic">${svgI(k, 1.9)}</span><b>${n}</b><small>${esc(secPreview(k))}</small></button>`).join("")}</div>
      <div class="sec-grid two"><button type="button" class="sec-tile mini" data-bulk="1">✍️ <b>Escribir mi semana</b></button><button type="button" class="sec-tile mini" data-horario="1">🗓 <b>Mi horario</b></button><button type="button" class="sec-tile mini" data-more="week">📊 <b>Estadísticas</b></button><button type="button" class="sec-tile mini" data-more="theme">🎨 <b>Apariencia</b></button></div>`);
  }
  // ---------- command palette (Ctrl/⌘+K or the center button) ----------
  function paletteSheet() {
    const ACTS = [["Nuevo recordatorio", "🔔", avisoSheet], ["Nuevo evento", "📅", () => eventSheet({ due: calSel || today() })], ["Escribir mi semana", "✍️", bulkSheet], ["Nueva fecha", "⭐", () => diaSheet(null)], ["Nueva lista", "🗂", () => listSheet(null)], ["Nuevo hábito", "🔥", () => habitSheet(null)], ["Modo foco", "⏱", focusSheet], ["Mi horario", "🗓", horarioSheet], ["Tu semana", "📊", weekSheet], ["Apariencia", "🎨", themeSheet], ["Respaldo", "💾", backupSheet], ["Sincronizar", "🔄", syncSheet]];
    openSheet("¿Qué quieres agregar?", `<div class="pal"><div class="pal-quick"><button type="button" data-pq="rec"><span>🔔</span>Recordatorio</button><button type="button" data-pq="ev"><span>📅</span>Evento</button><button type="button" data-pq="dia"><span>⭐</span>Fecha</button><button type="button" data-pq="lista"><span>🗂</span>Lista</button><button type="button" data-pq="hab"><span>🔥</span>Hábito</button><button type="button" data-pq="bulk"><span>✍️</span>Mi semana</button></div><div class="srch">${svgI("search")}<input class="in" id="palIn" aria-label="Tarea o búsqueda" placeholder="Escribe una tarea o busca…" autocomplete="off"></div><div class="pal-res" id="palRes"></div><p class="muted pal-tip">Ej: “llamar a Ana mañana 5pm”, “pagar luz el 15 8am”. Entiendo fechas y horas.</p></div>`, () => {
      let res = [];
      const run = () => {
        const raw = $("palIn").value.trim(), q = norm(raw); res = [];
        if (q) for (const [k, n] of SECTIONS) if (norm(n).includes(q)) res.push({ ic: svgI(k), t: n, s: secPreview(k), go: () => { closeSheet(); go(k); } });
        if (q) for (const [n, e, fn] of ACTS) if (norm(n).includes(q)) res.push({ ic: `<span class="pe">${e}</span>`, t: n, s: "Acción", go: fn });
        if (q) {
          for (const L of lists) if (norm(L.name).includes(q)) res.push({ ic: `<span class="pe">${esc(L.emoji)}</span>`, t: L.name, s: "Lista", go: () => { closeSheet(); view = "listas"; openList = L.id; render(); } });
          for (const x of tasks.filter((x) => norm(x.title).includes(q)).slice(0, 8)) res.push({ ic: `<span class="pe">${x.done ? "✅" : "◻️"}</span>`, t: x.title, s: [x.due ? nice(x.due) : "", x.time || "", x.list ? (listOf(x.list) || {}).name : ""].filter(Boolean).join(" · ") || "Tarea", go: () => editTask(x.id) });
          for (const b of blocks.filter((b) => norm(b.title).includes(q))) res.push({ ic: `<span class="pe">🗓</span>`, t: b.title, s: `Horario fijo · ${b.start}–${b.end}`, go: () => blockSheet(b.id) });
          res.push({ ic: `<span class="pe">＋</span>`, t: `Crear “${raw}”`, s: "Nueva tarea (entiende fechas, horas y montos)", go: async () => { closeSheet(); await quickAdd(raw); } });
        }
        $("palRes").innerHTML = res.slice(0, 18).map((r, i) => `<button type="button" class="pal-row${i === 0 ? " first" : ""}" data-pal="${i}"><span class="pr-ic">${r.ic}</span><span><b>${esc(r.t)}</b><small>${esc(r.s)}</small></span></button>`).join("");
      };
      $("sheetBody").querySelector(".pal-quick").onclick = (e) => { const b = e.target.closest("[data-pq]"); if (!b) return; ({ rec: avisoSheet, lista: () => listSheet(null), hab: () => habitSheet(null), ev: () => eventSheet({ due: view === "agenda" ? calSel : today() }), pago: pagoSheet, dia: () => diaSheet(null), bulk: bulkSheet })[b.dataset.pq](); };
      $("palIn").addEventListener("input", run);
      $("palIn").addEventListener("keydown", (e) => { if (e.key === "Enter" && res[0]) { e.preventDefault(); res[0].go(); } });
      $("palRes").addEventListener("click", (e) => { const b = e.target.closest("[data-pal]"); if (b && res[+b.dataset.pal]) res[+b.dataset.pal].go(); });
      run(); if (innerWidth >= 960) setTimeout(() => $("palIn") && $("palIn").focus(), 250);
    });
  }
  // ---------- smart lists & kanban ----------
  const SMART = [["@hoy", "☀️", "Hoy"], ["@semana", "📆", "Próximos 7 días"], ["@prio", "★", "Importantes"], ["@pagos", "💰", "Con pago"], ["@sinfecha", "🗃", "Sin fecha"], ["@hechas", "✅", "Hechas (7 días)"]];
  function smartTasks(k, withDone) {
    const t = today(), w = ymd(addDays(new Date(), 7)), ago = ymd(addDays(new Date(), -7));
    if (k === "@hechas") return tasks.filter((x) => x.done && diaH(x.doneAt) >= ago).sort(sortTasks);
    const f = { "@hoy": (x) => x.due && x.due <= t, "@semana": (x) => x.due && x.due >= t && x.due <= w, "@prio": (x) => x.prio, "@pagos": (x) => x.monto, "@sinfecha": (x) => !x.due }[k];
    const recent = (x) => diaH(x.doneAt) >= t;
    return f ? tasks.filter((x) => f(x) && (!x.done || (withDone && recent(x)))).sort(sortTasks) : [];
  }
  const boardMode = (id) => ls.get("foco-board-" + id, "") === "1";
  function boardHtml(mine) {
    const cols = [["todo", "Por hacer", mine.filter((x) => !x.done && x.status !== "doing")], ["doing", "Haciendo", mine.filter((x) => !x.done && x.status === "doing")], ["done", "Hecho", mine.filter((x) => x.done).slice(0, 12)]];
    return `<div class="board">${cols.map(([k, n, arr]) => `<div class="bcol" data-col="${k}"><div class="bc-h"><b>${n}</b><span>${arr.length}</span></div>${arr.map((x) => `<div class="bcard${x.prio ? " prio" : ""}" draggable="true" data-card="${esc(x.id)}" style="--lc:${x.list ? listColor(x.list) : "var(--accent)"}"><button type="button" class="bc-t" data-edit="${esc(x.id)}">${esc(x.title)}</button><small>${[x.due ? nice(x.due) : "", x.time || "", x.monto ? money(x.monto, x.moneda) : ""].filter(Boolean).join(" · ")}</small><div class="bc-a">${k !== "todo" ? `<button type="button" data-move="${esc(x.id)}" data-to="${k === "done" ? "doing" : "todo"}" aria-label="Mover a la izquierda">◀</button>` : "<span></span>"}${k !== "done" ? `<button type="button" data-move="${esc(x.id)}" data-to="${k === "todo" ? "doing" : "done"}" aria-label="Mover a la derecha">▶</button>` : ""}</div></div>`).join("") || `<div class="bc-empty">Arrastra aquí</div>`}</div>`).join("")}</div>`;
  }
  async function moveCard(id, to) {
    const x = tasks.find((t) => t.id === id); if (!x) return;
    if (to === "done") { if (!x.done) { await store.setTask({ ...x, status: "" }); return toggleTask(id, document.querySelector(`[data-card="${CSS.escape(id)}"]`)); } return; }
    await store.setTask({ ...x, done: false, doneAt: null, status: to === "doing" ? "doing" : "" }); buzz(8);
  }
  // ======================= dinero, días importantes, semana rápida =======================
  const money = (v, cur = "PEN") => (cur === "USD" ? "US$ " : "S/ ") + Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const KIND = { cumple: ["🎂", "Cumpleaños"], aniv: ["💍", "Aniversario"], entrega: ["📌", "Entrega / examen"], feriado: ["🇵🇪", "Feriado"], otro: ["⭐", "Especial"] };
  function nextOcc(x, from = today()) {
    if (!x.yearly) return x.date;
    const [, mm, dd] = x.date.split("-"), y = +from.slice(0, 4);
    let c = `${y}-${mm}-${dd}`; if (c < from) c = `${y + 1}-${mm}-${dd}`; return c;
  }
  const daysTo = (dstr) => Math.round((parseYmd(dstr) - parseYmd(today())) / 864e5);
  const diasOn = (dstr) => dias.filter((x) => (x.yearly ? x.date.slice(5) === dstr.slice(5) && dstr.slice(0, 4) >= x.date.slice(0, 4) : x.date === dstr));
  function upcomingDias(n = 3, within = 400) { return dias.map((x) => ({ ...x, on: nextOcc(x) })).filter((x) => x.on >= today() && daysTo(x.on) <= within).sort((a, b) => a.on.localeCompare(b.on)).slice(0, n); }
  const whenTxt = (n) => (n === 0 ? "¡Hoy!" : n === 1 ? "Mañana" : `En ${n} días`);
  function diasSheet() {
    const list = dias.map((x) => ({ ...x, on: nextOcc(x) })).sort((a, b) => a.on.localeCompare(b.on));
    openSheet("Días importantes", diasInner(list));
  }
  function diaRow(x) {
    const n = daysTo(x.on), age = x.kind === "cumple" || x.kind === "aniv" ? +x.on.slice(0, 4) - +x.date.slice(0, 4) : 0;
    return `<button type="button" class="dia-row" data-dia="${esc(x.id)}"><span class="de">${KIND[x.kind] ? KIND[x.kind][0] : "⭐"}</span><span><b>${esc(x.title)}</b><small>${parseYmd(x.on).getDate()} de ${MONTHS[parseYmd(x.on).getMonth()]}${x.yearly ? " · cada año" : ""}${age > 0 && x.date.slice(0, 4) !== "2000" ? ` · ${age} ${x.kind === "cumple" ? "años" : "años juntos"}` : ""}</small></span><em class="${n <= 7 ? "soon" : ""}">${whenTxt(n)}</em></button>`;
  }
  function diasInner(list) {
    const mine = list.filter((x) => x.kind !== "feriado"), fer = list.filter((x) => x.kind === "feriado");
    return `<div class="actions dias-top"><button class="btn primary" type="button" data-newdia="1">+ Agregar fecha</button>${fer.length ? "" : `<button class="btn" type="button" data-feriados="1">🇵🇪 Feriados de Perú</button>`}</div>
      <h3 class="dias-h">Tus fechas <span class="n">${mine.length}</span></h3>
      ${mine.length ? `<div class="dias-list">${mine.map(diaRow).join("")}</div>` : `<div class="card empty">Aún no tienes fechas tuyas.<br>Toca <b>+ Agregar fecha</b> o escribe en la barra, por ejemplo <b>“cumpleaños de mamá el 14/05”</b>.</div>`}
      ${fer.length ? `<details class="fer-box"><summary>🇵🇪 Feriados <span class="n">${fer.length}</span></summary><div class="dias-list">${fer.map(diaRow).join("")}</div></details>` : ""}`;
  }
  async function addFeriados() {
        const y = new Date().getFullYear(), F = [["01-01", "Año Nuevo"], ["05-01", "Día del Trabajo"], ["06-07", "Día de la Bandera"], ["06-29", "San Pedro y San Pablo"], ["07-23", "Día de la Fuerza Aérea"], ["07-28", "Fiestas Patrias"], ["07-29", "Fiestas Patrias"], ["08-06", "Batalla de Junín"], ["08-30", "Santa Rosa de Lima"], ["10-08", "Combate de Angamos"], ["11-01", "Todos los Santos"], ["12-08", "Inmaculada Concepción"], ["12-09", "Batalla de Ayacucho"], ["12-25", "Navidad"]];
        const have = new Set(dias.filter((x) => x.kind === "feriado").map((x) => x.date.slice(5)));
        const add = F.filter(([md]) => !have.has(md)).map(([md, t]) => ({ id: uid("d"), title: t, date: `${y}-${md}`, yearly: true, kind: "feriado" }));
        await store.setDias([...dias, ...add]); toast(add.length ? `${add.length} feriados agregados 🇵🇪` : "Ya tenías los feriados"); if (view === "fechas") render(true); else diasSheet();
      }
  function diaSheet(id) {
    const x = id ? dias.find((d) => d.id === id) : { title: "", date: calSel || today(), yearly: true, kind: "cumple" };
    if (!x) return;
    openSheet(id ? "Editar fecha" : "Nueva fecha", `
      <div class="field"><label for="diT">Qué es</label><input class="in" id="diT" value="${esc(x.title)}" placeholder="Ej: Cumpleaños de mamá"></div>
      <div class="field"><span class="lbl">Tipo</span>${segBtns("dik", Object.entries(KIND).map(([k, [e, n]]) => [k, `${e} ${n}`]), x.kind)}</div>
      <div class="field"><label for="diD">Fecha</label><input class="in" type="date" id="diD" value="${esc(x.date)}"></div>
      <details class="more-opts"><summary>Más opciones <small>si se repite cada año</small></summary>
      <div class="field"><span class="lbl">Se repite</span>${segBtns("diy", [["1", "Cada año"], ["0", "Solo esa vez"]], x.yearly ? "1" : "0")}</div>
      </details>
      <div class="actions">${id ? `<button class="btn danger" type="button" id="diDel">Eliminar</button>` : `<button class="btn" type="button" id="diBack">${view === "fechas" ? "Cancelar" : "Volver"}</button>`}<button class="btn primary" type="button" id="diSave">${id ? "Guardar" : "Agregar"}</button></div>`, () => {
      const root = $("sheetBody"); bindSeg(root, "dik", false, (v) => { if (v === "entrega" || v === "otro") root.querySelector('[data-seg="diy"] [data-v="0"]').click(); else root.querySelector('[data-seg="diy"] [data-v="1"]').click(); }); bindSeg(root, "diy");
      if (!id) setTimeout(() => $("diT").focus(), 300);
      const after = () => { if (view === "fechas") { closeSheet(); render(true); } else diasSheet(); };
      if ($("diBack")) $("diBack").onclick = () => (view === "fechas" ? closeSheet() : diasSheet());
      $("diSave").onclick = async () => {
        const title = $("diT").value.trim(), date = $("diD").value; if (!title) return $("diT").focus(); if (!date) { $("diD").focus(); return toast("Elige la fecha"); }
        const item = { id: id || uid("d"), title: cap1(title), date, yearly: segVal(root, "diy") === "1", kind: segVal(root, "dik") || "otro" };
        await store.setDias(id ? dias.map((d) => (d.id === id ? item : d)) : [...dias, item]); buzz(12); toast("Guardado ⭐"); after();
      };
      if ($("diDel")) $("diDel").onclick = async () => { await store.setDias(dias.filter((d) => d.id !== id)); toast("Eliminado", () => store.setDias([...dias, x])); after(); };
    });
  }
  // ---------- pagos ----------
  function pagosData() {
    const t = today(), ms = t.slice(0, 7), pays = tasks.filter((x) => x.monto && x.due && x.due.slice(0, 7) === ms);
    const sum = (arr) => { const o = {}; for (const x of arr) o[x.moneda] = (o[x.moneda] || 0) + x.monto; return o; };
    const pend = pays.filter((x) => !x.done).sort((a, b) => a.due.localeCompare(b.due)), paid = pays.filter((x) => x.done);
    const late = tasks.filter((x) => x.monto && !x.done && x.due && x.due < t);
    const nodate = tasks.filter((x) => x.monto && !x.done && !x.due).sort((a, b) => (a.created || 0) - (b.created || 0));
    return { pend, paid, late, nodate, porPagar: sum([...pend, ...nodate]), pagado: sum(paid), next: pend.find((x) => x.due >= t) || null };
  }
  const sumTxt = (o) => Object.keys(o).length ? Object.entries(o).map(([c, v]) => money(v, c)).join(" + ") : money(0);
  function pagosParts() {
    const P = pagosData(), all = [...P.late.filter((x) => !P.pend.includes(x)), ...P.pend];
    const row = (x) => `<div class="pay-row${x.done ? " paid" : ""}${!x.done && x.due && x.due < today() ? " late" : ""}"><button type="button" class="check" data-toggle="${esc(x.id)}" aria-label="Marcar pagado">${svgI("check", 3)}</button><button type="button" class="pay-t" data-edit="${esc(x.id)}"><b>${esc(x.title)}</b><small>${!x.done && x.due && x.due < today() ? "⚠ Vencido · " : ""}${x.due ? esc(nice(x.due)) : "Sin fecha"}${x.rep ? " · 🔁 " + esc(REP_LABEL[x.rep]) : ""}</small></button><b class="pay-m">${esc(money(x.monto, x.moneda))}</b></div>`;
    return pagosInner(P, all, row);
  }
  function pagosSheet() {
    const P = pagosData(), all = [...P.late.filter((x) => !P.pend.includes(x)), ...P.pend];
    const row = (x) => `<div class="pay-row${x.done ? " paid" : ""}${!x.done && x.due && x.due < today() ? " late" : ""}"><button type="button" class="check" data-toggle="${esc(x.id)}" aria-label="Marcar pagado">${svgI("check", 3)}</button><button type="button" class="pay-t" data-edit="${esc(x.id)}"><b>${esc(x.title)}</b><small>${!x.done && x.due && x.due < today() ? "⚠ Vencido · " : ""}${x.due ? esc(nice(x.due)) : "Sin fecha"}${x.rep ? " · 🔁 " + esc(REP_LABEL[x.rep]) : ""}</small></button><b class="pay-m">${esc(money(x.monto, x.moneda))}</b></div>`;
    openSheet("Pagos y vencimientos", pagosInner(P, all, row));
  }
  function pagosInner(P, all, row) {
    return `<div class="pay-kpis"><div><small>Por pagar este mes</small><b>${esc(sumTxt(P.porPagar))}</b></div><div><small>Ya pagado</small><b class="ok">${esc(sumTxt(P.pagado))}</b></div></div>
      ${all.length ? `<h4 class="sheet-sub">Pendientes</h4>${all.map(row).join("")}` : !P.nodate.length ? `<div class="card empty">Nada pendiente este mes 🎉</div>` : ""}
      ${P.nodate.length ? `<h4 class="sheet-sub">Sin fecha</h4>${P.nodate.map(row).join("")}` : ""}
      ${P.paid.length ? `<h4 class="sheet-sub">Pagados</h4>${P.paid.map(row).join("")}` : ""}
      <p class="muted" style="font-size:12.5px;margin:12px 2px 0">Escribe por ejemplo <b>pagar luz 120 soles el 15 cada mes</b> y queda como pago con su vencimiento. Al marcarlo, se pasa a “pagados”.</p>`;
  }
  // ---------- escribir la semana de una vez ----------
  const DAYW = { lun: 1, mar: 2, mie: 3, mié: 3, jue: 4, vie: 5, sab: 6, sáb: 6, dom: 0 };
  function parseDaysPrefix(line) {
    const m = line.match(/^\s*((?:todos los d[ií]as|diario|cada d[ií]a|fin(?:es)? de semana|(?:lun|mar|mi[eé]|jue|vie|s[aá]b|dom)[a-zéá]*\.?(?:\s*(?:,|y|-|a)\s*(?:lun|mar|mi[eé]|jue|vie|s[aá]b|dom)[a-zéá]*\.?)*))\s+(.+)$/i);
    if (!m) return null;
    const head = norm(m[1]);
    if (/todos|diario|cada dia/.test(head)) return { days: [0, 1, 2, 3, 4, 5, 6], rest: m[2] };
    if (/fin/.test(head)) return { days: [6, 0], rest: m[2] };
    const toks = head.match(/(lun|mar|mie|jue|vie|sab|dom)/g) || [], seps = head.match(/\s(a|-)\s|\ba\b/g);
    let days = toks.map((k) => DAYW[k]);
    if (toks.length === 2 && /\s(a|-)\s/.test(" " + head + " ")) { const a = DAYW[toks[0]], b = DAYW[toks[1]], order = [1, 2, 3, 4, 5, 6, 0]; const ia = order.indexOf(a), ib = order.indexOf(b); days = ia <= ib ? order.slice(ia, ib + 1) : [...order.slice(ia), ...order.slice(0, ib + 1)]; }
    return days.length ? { days: [...new Set(days)], rest: m[2] } : null;
  }
  function bulkParse(text) {
    return text.split(/\n+/).map((l) => l.trim()).filter(Boolean).map((line) => {
      let place = ""; const at = line.match(/\s@\s*(.+)$/); if (at) { place = at[1].trim(); line = line.slice(0, at.index).trim(); }
      const dp = parseDaysPrefix(line);
      if (dp) { const rest2 = (" " + dp.rest).replace(/\s(\d{1,2}(?::\d\d)?)\s*(a|-|–|hasta)\s*(\d{1,2}(?::\d\d)?)(?=\s|$)/i, " de $1 a $3").trim(); const q = parseQuick(rest2, today()); if (q.time && q.end) return { kind: "b", title: q.title, days: dp.days, start: q.time, end: q.end, place }; return { kind: "err", line, why: "Para lo semanal pon hora de inicio y fin, ej: 8 a 10" }; }
      const q = parseQuick(line, calSel || today());
      if (!q.title) return { kind: "err", line, why: "No entendí qué es" };
      return { kind: "t", title: q.title, due: q.due || calSel || today(), time: q.time, end: q.end, rep: q.rep, prio: q.prio, monto: q.monto, moneda: q.moneda, place };
    });
  }
  function bulkSheet() {
    openSheet("Escribir mi semana", `<p class="muted" style="margin:0 0 8px;font-size:13.5px">Una actividad por línea. Las que empiezan con días (<b>lun y mié</b>, <b>lun a vie</b>) quedan en tu horario fijo; las demás, como eventos. Usa <b>@</b> para el lugar.</p>
      <textarea class="in bulk-in" id="bkIn" rows="7" placeholder="lun y mié 8 a 10 cálculo @ Aula 204&#10;lun a vie 9am a 6pm trabajo @ Oficina&#10;mar y jue 7pm a 8:30pm gym&#10;15/12 10am a 11am dentista @ Clínica&#10;pagar luz 120 soles el 15 cada mes"></textarea>
      <div id="bkPrev" class="bulk-prev"></div>
      <div class="actions"><button class="btn" type="button" data-horario="1">Mi horario</button><button class="btn primary" type="button" id="bkGo" disabled>Agregar todo</button></div>`, () => {
      let items = [];
      const draw = () => {
        items = bulkParse($("bkIn").value);
        $("bkPrev").innerHTML = items.map((x) => x.kind === "b" ? `<div class="bp b">🗓 <b>${esc(x.title)}</b><span>${WEEK_ORDER.filter((d) => x.days.includes(d)).map((d) => DAY1[d]).join(" ")} · ${x.start}–${x.end}${x.place ? " · " + esc(x.place) : ""}</span></div>`
          : x.kind === "t" ? `<div class="bp t">📅 <b>${esc(x.title)}</b><span>${esc(nice(x.due))}${x.time ? " · " + x.time + (x.end ? "–" + x.end : "") : ""}${x.rep ? " · 🔁 " + esc(REP_LABEL[x.rep]) : ""}${x.monto ? " · 💰 " + esc(money(x.monto, x.moneda)) : ""}${x.place ? " · " + esc(x.place) : ""}</span></div>`
          : `<div class="bp e">⚠ <b>${esc(x.line)}</b><span>${esc(x.why)}</span></div>`).join("");
        $("bkGo").disabled = !items.some((x) => x.kind !== "err"); $("bkGo").textContent = `Agregar ${items.filter((x) => x.kind !== "err").length || ""}`.trim();
      };
      $("bkIn").addEventListener("input", draw); setTimeout(() => $("bkIn").focus(), 300);
      $("bkGo").onclick = async () => {
        const bs = items.filter((x) => x.kind === "b").map((x) => ({ id: uid("b"), title: cap1(x.title), days: x.days, start: x.start, end: x.end, place: x.place, color: COLORS[(blocks.length + Math.floor(Math.random() * 8)) % COLORS.length], skip: [], from: today(), until: "" }));
        if (bs.length) await store.setBlocks([...blocks, ...bs]);
        const ts = items.filter((x) => x.kind === "t");
        for (const x of ts) await store.setTask({ id: uid("t"), title: cap1(x.title), list: null, due: x.due, time: x.time || null, end: x.end || null, rep: x.rep || "", prio: !!x.prio, monto: x.monto || null, moneda: x.moneda || "PEN", place: x.place || "", remind: 10, done: false, created: Date.now(), notes: "", sub: [] });
        closeSheet(); buzz([15, 30, 15]); toast(`Listo: ${bs.length} en tu horario fijo y ${ts.length} evento${ts.length === 1 ? "" : "s"} ✓`);
      };
    });
  }
  // ---------- bento cards for Hoy ----------
  function nextUpCard() {
    const t = today(), nowM = new Date().getHours() * 60 + new Date().getMinutes();
    const ev = eventsOn(t).filter((e) => e.e > nowM && !e.done);
    const cur = ev.find((e) => e.s <= nowM), nx = ev.find((e) => e.s > nowM);
    const e = cur || nx;
    if (!e) return `<section class="bento nextup free"><small class="bl">Ahora</small><b class="nu-t">Tiempo libre</b><span class="nu-s">No tienes nada más agendado hoy.</span><button class="lnk" type="button" data-newev="1">+ Agendar algo</button></section>`;
    const mins = cur ? e.e - nowM : e.s - nowM, h = Math.floor(mins / 60), m = mins % 60;
    return `<section class="bento nextup${cur ? " live" : ""}" style="--ec:${e.color}" ${e.kind === "b" ? `data-blk="${esc(e.id)}"` : `data-ev="${esc(e.id)}"`}><small class="bl">${cur ? "● Ahora" : "Siguiente"}</small><b class="nu-t">${esc(e.title)}</b><span class="nu-s">${fromMin(e.s)}${e.open ? "" : "–" + fromMin(e.e)}${e.place ? " · " + esc(e.place) : ""}</span><span class="nu-c">${cur ? "termina en " : "en "}<b>${h ? h + " h " : ""}${m} min</b></span></section>`;
  }
  function diasCard() {
    const U = upcomingDias(3, 60);
    return `<section class="bento diasc"><div class="bh"><small class="bl">Días importantes</small><button class="lnk" type="button" data-dias="1">Ver todos →</button></div>${U.length ? U.map((x) => `<div class="dc-row"><span>${KIND[x.kind] ? KIND[x.kind][0] : "⭐"}</span><b>${esc(x.title)}</b><em class="${daysTo(x.on) <= 3 ? "soon" : ""}">${whenTxt(daysTo(x.on))}</em></div>`).join("") : `<button class="dc-empty" type="button" data-newdia="1">+ Agrega cumpleaños, entregas o feriados</button>`}</section>`;
  }
  function pagosCard() {
    const P = pagosData();
    if (!P.pend.length && !P.paid.length && !P.late.length && !P.nodate.length) return `<section class="bento pagosc"><div class="bh"><small class="bl">Pagos del mes</small><button class="lnk" type="button" data-pagos="1">Abrir →</button></div><span class="nu-s">Escribe <b>pagar luz 120 soles el 15</b> y llevo tus vencimientos.</span></section>`;
    return `<section class="bento pagosc" data-pagos="1"><div class="bh"><small class="bl">Pagos del mes</small><button class="lnk" type="button" data-pagos="1">Abrir →</button></div><b class="pc-big">${esc(sumTxt(P.porPagar))}</b><span class="nu-s">por pagar${P.late.length ? ` · <b class="warn">${P.late.length} vencido${P.late.length === 1 ? "" : "s"}</b>` : ""}</span>${P.next ? `<span class="pc-next">Próximo: <b>${esc(P.next.title)}</b> · ${esc(nice(P.next.due))}</span>` : ""}</section>`;
  }
  // ---------- schedule (blocks + timed tasks) ----------
  const blocksOn = (dstr) => blocks.filter((b) => b.days.includes(parseYmd(dstr).getDay()) && !(b.skip || []).includes(dstr) && (!b.from || dstr >= b.from) && (!b.until || dstr <= b.until));
  function eventsOn(dstr) {
    const prev = ymd(addDays(parseYmd(dstr), -1));
    const B = (b, cont) => { const s0 = toMin(b.start), e0 = toMin(b.end), over = e0 < s0; return { kind: "b", id: b.id, title: b.title, s: cont ? 0 : s0, e: cont ? e0 : over ? 1440 : e0, endTxt: over && !cont ? b.end : "", cont, color: b.color, place: b.place }; };
    const ev = blocksOn(dstr).map((b) => B(b, false));
    for (const b of blocksOn(prev)) if (toMin(b.end) < toMin(b.start)) ev.push(B(b, true));
    const T = (x, cont) => { const s0 = toMin(x.time), e0 = x.end ? toMin(x.end) : null, over = e0 != null && e0 < s0; return { kind: "t", id: x.id, title: x.title, s: cont ? 0 : s0, e: cont ? e0 : e0 == null ? Math.min(s0 + 45, 1440) : over ? 1440 : e0, endTxt: over && !cont ? x.end : "", cont, open: !x.end, color: x.list ? listColor(x.list) : "var(--accent)", done: x.done, prio: x.prio, place: x.place || "" }; };
    for (const x of tasks) { if (x.due === dstr && x.time) ev.push(T(x, false)); else if (x.due === prev && x.time && x.end && x.end < x.time) ev.push(T(x, true)); }
    ev.sort((a, b) => a.s - b.s || b.e - a.e);
    // side-by-side columns for overlaps
    let group = [], gEnd = -1;
    const flush = () => { const cols = []; for (const e of group) { let c = cols.findIndex((end) => end <= e.s); if (c < 0) { c = cols.length; cols.push(0); } cols[c] = e.e; e.col = c; } for (const e of group) e.cols = cols.length; group = []; };
    for (const e of ev) { if (e.s >= gEnd && group.length) flush(); group.push(e); gEnd = Math.max(gEnd, e.e); }
    if (group.length) flush();
    return ev;
  }
  function clashWith(x) {
    if (!x || !x.due || !x.time) return null;
    const s0 = toMin(x.time), e0 = x.end ? (toMin(x.end) <= s0 ? 1440 : toMin(x.end)) : s0 + 30;
    const bare = (id) => String(id).replace(/^t_/, "");
    return eventsOn(x.due).find((e) => !(e.kind === "t" && bare(e.id) === bare(x.id)) && !e.done && e.s < e0 && e.e > s0) || null;
  }
  const clashTxt = (x) => { const c = clashWith(x); return c ? ` · ⚠ choca con ${c.title} (${fromMin(c.s)}${c.open ? "" : "–" + (c.endTxt || fromMin(c.e))})` : ""; };
  function busyInfo(dstr) {
    const ev = eventsOn(dstr).filter((e) => !e.done), lo = 8 * 60, hi = 22 * 60; let busy = 0, cur = lo; const gaps = [];
    for (const e of [...ev].sort((a, b) => a.s - b.s)) { const s0 = Math.max(e.s, lo), e0 = Math.min(e.e, hi); if (e0 <= s0) continue; if (s0 > cur) gaps.push([cur, s0]); if (e0 > cur) { busy += e0 - Math.max(s0, cur); cur = e0; } }
    if (cur < hi) gaps.push([cur, hi]);
    return { busy, free: hi - lo - busy, gaps: gaps.filter((g) => g[1] - g[0] >= 30) };
  }
  const HP = () => (innerWidth >= 960 ? 60 : 54);
  function timeline(days) {
    const t = today(), hp = HP(); let h0 = 6, h1 = 24;
    const all = days.map((d) => [d, eventsOn(d)]);
    for (const [, ev] of all) for (const e of ev) { h0 = Math.min(h0, Math.floor(e.s / 60)); }
    const nowM = new Date().getHours() * 60 + new Date().getMinutes(), H = (h1 - h0) * hp;
    const hours = Array.from({ length: h1 - h0 }, (_, i) => h0 + i);
    const head = days.length > 1 ? `<div class="tl-head" style="--n:${days.length}"><span></span>${days.map((d) => { const dd = parseYmd(d), n = tasks.filter((x) => x.due === d && !x.done && !x.time).length; return `<button type="button" class="tl-dh${d === t ? " today" : ""}${d === calSel ? " sel" : ""}" data-dayview="${d}"><small>${DAY1[dd.getDay()]}</small><b>${dd.getDate()}</b>${n ? `<em>${n} sin hora</em>` : ""}</button>`; }).join("")}</div>` : "";
    return `<div class="tl-wrap${days.length > 1 ? " wk" : ""}">${head}<div class="tl" style="--hp:${hp}px;--n:${days.length}">
      <div class="tl-hours" style="height:${H}px">${hours.map((h) => `<span style="top:${(h - h0) * hp}px">${pad(h)}:00</span>`).join("")}</div>
      ${all.map(([d, ev]) => `<div class="tl-col${d === t ? " today" : ""}${d < t ? " past" : ""}" data-day="${d}" data-h0="${h0}" style="height:${H}px">${ev.map((e) => {
        const top = ((e.s - h0 * 60) / 60) * hp, ht = Math.max(((e.e - e.s) / 60) * hp - 3, 24), small = ht < 44;
        const past = d < t || (d === t && e.e <= nowM), now = d === t && e.s <= nowM && e.e > nowM;
        return `<button type="button" class="ev ${e.kind === "b" ? "blk" : "tsk"}${e.done ? " done" : ""}${past ? " past" : ""}${now ? " now" : ""}${small ? " small" : ""}${e.open ? " open" : ""}" ${e.kind === "b" ? `data-blk="${esc(e.id)}" data-bday="${d}"` : `data-ev="${esc(e.id)}"`} style="top:${top.toFixed(1)}px;height:${ht.toFixed(1)}px;left:calc(${e.col} * 100% / ${e.cols} + 2px);width:calc(100% / ${e.cols} - 4px);--ec:${e.color}"><b>${e.kind === "t" ? (e.done ? "✓ " : e.prio ? "★ " : "") : ""}${esc(e.title)}</b><small>${e.cont ? "hasta " + fromMin(e.e) + " · viene de ayer" : fromMin(e.s) + (e.open ? "" : "–" + (e.endTxt || fromMin(e.e)))}${e.place ? " · " + esc(e.place) : ""}</small></button>`;
      }).join("")}${d === t && nowM >= h0 * 60 ? `<div class="tl-now" style="top:${(((nowM - h0 * 60) / 60) * hp).toFixed(1)}px"><span>${fromMin(nowM)}</span></div>` : ""}${agSlot && agSlot.due === d ? `<div class="tl-slot" style="top:${(((toMin(agSlot.time) - h0 * 60) / 60) * hp).toFixed(1)}px;height:${hp - 3}px">+ ${agSlot.time}–${agSlot.end}</div>` : ""}</div>`).join("")}
    </div></div>`;
  }
  function weekDays(d) { const x = parseYmd(d), mon = addDays(x, -((x.getDay() + 6) % 7)); return Array.from({ length: 7 }, (_, i) => ymd(addDays(mon, i))); }
  let porHoras = ls.get("foco-porhoras", "0") === "1";
  function agToolbar() {
    const sd = parseYmd(calSel), wk = weekDays(calSel), a = parseYmd(wk[0]), z = parseYmd(wk[6]);
    const title = agView === "dia" ? `<span class="dsem">${cap1(DAYS[sd.getDay()])}</span> <b class="dnum">${sd.getDate()}</b> <span class="yr">de ${innerWidth < 360 ? MONTHS[sd.getMonth()].slice(0, 3) : MONTHS[sd.getMonth()]}</span>` : agView === "semana" ? `${a.getDate()} ${MONTHS[a.getMonth()].slice(0, 3)} – ${z.getDate()} ${MONTHS[z.getMonth()].slice(0, 3)}` : `${cap1(MONTHS[calMonth.getMonth()])} <span class="yr">${calMonth.getFullYear()}</span>`;
    return `<div class="ag-bar"><div class="ag-views" role="tablist">${[["dia", "Día"], ["semana", "Semana"], ["mes", "Mes"]].map(([k, l]) => `<button type="button" role="tab" data-agv="${k}" aria-selected="${agView === k}">${l}</button>`).join("")}</div>
      </div>
      <div class="cal-head ${agView === "dia" ? "gr" : ""}"><h2>${title}</h2><button class="cal-nav" type="button" ${agView === "mes" ? 'data-cal="-1"' : 'data-agnav="-1"'} aria-label="Anterior">${svgI("left")}</button><button class="cal-nav" type="button" ${agView === "mes" ? 'data-cal="0"' : 'data-agnav="0"'} aria-label="Hoy" style="width:auto;padding:0 12px;border-radius:99px;font-weight:800;font-size:13px">Hoy</button><button class="cal-nav" type="button" ${agView === "mes" ? 'data-cal="1"' : 'data-agnav="1"'} aria-label="Siguiente">${svgI("right")}</button></div>${agView === "dia" ? tira() : ""}${a4([["data-newev", "1", "plus", "Evento"], ["data-huec", "1", "search", "Hueco"], ["data-horario", "1", "repeat", "Horario"], ["data-bulk", "1", "listas", "Varios"]])}`;
  }
  const tira = () => `<div class="tira">${weekDays(calSel).map((k) => { const d = parseYmd(k), oc = Math.min(100, Math.round(busyInfo(k).busy / 8.4)), n = Math.min(3, eventsOn(k).length + tasks.filter((x) => x.due === k && !x.time && !x.done).length); return `<button type="button" data-dayview="${k}" aria-pressed="${k === calSel}"${k === today() ? ' class="hoy"' : ""} style="--oc:${oc}%" aria-label="${DAYS[d.getDay()]} ${d.getDate()}${oc ? `, ${durTxt(busyInfo(k).busy)} ocupado` : ""}"><small>${cap1(DAYS[d.getDay()].slice(0, 3))}</small><b>${d.getDate()}</b><span>${"<i></i>".repeat(n)}</span></button>`; }).join("")}</div>`;
  /* Los cuatro contadores de R&R: qué se venció, qué toca hoy y qué viene. */
  function plazos() {
    const t = today(), z = ymd(addDays(parseYmd(t), 3)), L = tasks.filter((x) => !x.done && x.due), n = (q) => L.filter(q).length;
    if (!L.length) return "";
    return `<div class="plz">${[["Vencidas", n((x) => x.due < t), "v"], ["Hoy", n((x) => x.due === t), "h"], ["En 3 días", n((x) => x.due > t && x.due <= z), ""], ["Después", n((x) => x.due > z), ""]].map(([k, c, s]) => `<button type="button" data-reto="v" class="${c ? s : "o"}" aria-label="${k}: ${c}. Ver recordatorios"><b>${c}</b><span>${k}</span></button>`).join("")}</div>`;
  }
  /* Tu día en orden: lo que tienes y los ratos libres, que se tocan para agendar. */
  function itinerario(B) {
    const hoy = calSel === today(), n = hoy ? nowMin() : -1, c = Math.ceil(n / 15) * 15, ev = eventsOn(calSel), T = B.busy + B.free || 1, EV = [...ev].sort((a, b) => a.s - b.s);
    const L = [...ev.map((e) => [e.s, e]), ...B.gaps.map(([a, b]) => [Math.max(a, c), b]).filter(([a, b]) => b - a >= 30).map(([a, b]) => [a, null, b])].sort((a, b) => a[0] - b[0]);
    const q = hoy ? L.reduce((a, x) => a + (x[1] ? 0 : x[2] - x[0]), 0) : B.free;
    return `<section class="iti"><p class="it-s"><b>${B.busy ? `${durTxt(B.busy)} ocupado` : ev.length ? `${ev.length} ${ev.length === 1 ? "evento" : "eventos"}` : "Día despejado"}</b>${q > 0 ? `<span>${hoy ? "Te quedan " : ""}${durTxt(q)} libre${hoy ? "s" : ""}</span>` : ""}</p><div class="it-b" aria-hidden="true"><i style="width:${Math.round(B.busy / T * 100)}%"></i></div><div class="lh" role="group" aria-label="Cómo ver el día"><button type="button" data-horas="0" aria-pressed="${!porHoras}">En lista</button><button type="button" data-horas="1" aria-pressed="${porHoras}">Por horas</button></div>
      ${porHoras ? "" : L.map(([a, e, b]) => e ? `<button type="button" class="it${e.done || (hoy && e.e <= n) ? " ya" : ""}${hoy && e.s <= n && e.e > n ? " aho" : ""}" ${e.kind === "b" ? `data-blk="${esc(e.id)}"` : `data-ev="${esc(e.id)}"`} style="--ec:var(--e${EV.indexOf(e) % 5});min-height:${Math.max(64, Math.min(150, Math.round((e.e - e.s) * .8)))}px"><time>${fromMin(e.s)}</time><i></i><span><b>${esc(e.title)}</b><small>${hoy && e.s <= n && e.e > n ? `Ahora, termina ${fromMin(e.e)}` : hoy && e.s > n && e.s - n < 720 ? `En ${durTxt(e.s - n)}` : e.done ? "Hecho" : e.open ? "Sin hora de fin" : `Hasta ${e.endTxt || fromMin(e.e)}`}${e.place ? `, ${esc(e.place)}` : ""}</small></span></button>` : `<button type="button" class="it li" data-gap="${fromMin(a)}|${fromMin(Math.min(b, a + 60))}|${calSel}"><time>${fromMin(a)}</time><i></i><span>${durTxt(b - a)} libre<em>+ Agendar</em></span></button>`).join("") || `<p class="it-0">${hoy ? "Ya no te queda nada por hoy." : "Nada con hora este día."}</p>`}</section>`;
  }
  function viewAgenda() {
    if (agView === "mes") return viewMes();
    if (agView === "semana") {
      const days = weekDays(calSel), tot = days.reduce((a, d) => a + busyInfo(d).busy, 0);
      return `<div class="view agenda tlv">${agToolbar()}
        <p class="ag-sub">${tot ? `${durTxt(tot)} ocupadas esta semana` : "Semana libre"} · toca una hora vacía para agregar${innerWidth >= 960 ? " · arrastra para mover" : ""}</p>
        ${timeline(days)}</div>`;
    }
    const untimed = tasks.filter((x) => x.due === calSel && !x.time).sort(sortTasks), B = busyInfo(calSel);
    const DI = diasOn(calSel);
    return `<div class="view agenda tlv">${agToolbar()}
      ${DI.map((x) => `<button type="button" class="dia-banner" data-dia="${esc(x.id)}">${KIND[x.kind] ? KIND[x.kind][0] : "⭐"} <b>${esc(x.title)}</b>${x.yearly && (x.kind === "cumple" || x.kind === "aniv") && x.date.slice(0, 4) < calSel.slice(0, 4) ? ` · ${+calSel.slice(0, 4) - +x.date.slice(0, 4)} años` : ""}</button>`).join("")}
      ${itinerario(B)}
      ${untimed.length ? `<section class="tasks"><h3>Sin hora<span class="n">${untimed.length}</span></h3>${untimed.map((x) => taskRow(x, true)).join("")}</section>` : ""}
      ${!eventsOn(calSel).length ? `<div class="card empty" style="padding:14px">No hay nada con hora este día.<br>Toca una hora abajo para agregar algo, o arma tu <button class="lnk" type="button" data-horario="1" style="margin:0">horario fijo →</button></div>` : ""}
      ${!porHoras ? "" : `${timeline([calSel])}
      <p class="ag-sub">Toca una hora vacía para agendar algo${innerWidth >= 960 ? " · arrastra un evento para cambiarle la hora" : ""}.</p>`}</div>`;
  }
  function todaySchedule() {
    const t = today(), ev = eventsOn(t); if (!ev.length) return "";
    const nowM = new Date().getHours() * 60 + new Date().getMinutes();
    const rest = ev.filter((e) => e.e > nowM), doneN = ev.length - rest.length, show = rest.slice(0, 4), nextI = show.findIndex((e) => e.s > nowM);
    return `<section class="sched"><h3>Tu horario de hoy<span class="n">${ev.length}</span><button class="lnk" type="button" data-goag="dia">Ver agenda →</button></h3>
      ${!rest.length ? `<div class="card empty" style="padding:12px">Terminaste tu horario de hoy 🎉</div>` : ""}
      <div class="sch-list">${show.map((e, i) => { const now = e.s <= nowM && e.e > nowM, past = e.e <= nowM; return `<button type="button" class="sch${now ? " now" : ""}${past ? " past" : ""}${i === nextI && !now ? " next" : ""}${e.done ? " done" : ""}" ${e.kind === "b" ? `data-blk="${esc(e.id)}"` : `data-ev="${esc(e.id)}"`} style="--ec:${e.color}"><span class="sch-t"><b>${fromMin(e.s)}</b>${e.open ? "" : `<small>${fromMin(e.e)}</small>`}</span><span class="sch-b"><b>${e.done ? "✓ " : ""}${esc(e.title)}</b><small>${now ? `Ahora · termina ${fromMin(e.e)}` : past ? "Terminó" : i === nextI ? `En ${durTxt(e.s - nowM)}` : e.kind === "b" ? "Horario fijo" : "Tarea"}${e.place ? " · " + esc(e.place) : ""}</small></span></button>`; }).join("")}</div>${doneN || rest.length > 4 ? `<p class="sch-more">${doneN ? `${doneN} ya terminaron` : ""}${doneN && rest.length > 4 ? " · " : ""}${rest.length > 4 ? `${rest.length - 4} más después` : ""}</p>` : ""}</section>`;
  }
  function icsExport() {
    const z = (d, hm) => d.replace(/-/g, "") + "T" + hm.replace(":", "") + "00";
    const escI = (v) => String(v || "").replace(/[\\,;]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
    const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"], L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FOCO//ES", "CALSCALE:GREGORIAN", "X-WR-CALNAME:FOCO"];
    const endDay = (d, s0, e0) => (e0 <= s0 ? ymd(addDays(parseYmd(d), 1)) : d);
    let n = 0;
    for (const b of blocks) {
      if (!b.days.length || (b.until && b.until < today())) continue;
      let d = parseYmd(b.from && b.from > today() ? b.from : today()); while (!b.days.includes(d.getDay())) d = addDays(d, 1);
      const day = ymd(d); n++;
      L.push("BEGIN:VEVENT", `UID:${b.id}@foco`, `DTSTAMP:${stamp}`, `DTSTART:${z(day, b.start)}`, `DTEND:${z(endDay(day, b.start, b.end), b.end)}`, `RRULE:FREQ=WEEKLY;BYDAY=${b.days.map((x) => BYDAY[x]).join(",")}${b.until ? ";UNTIL=" + b.until.replace(/-/g, "") + "T235959" : ""}`, ...(b.skip || []).filter((k) => k >= today()).map((k) => `EXDATE:${z(k, b.start)}`), `SUMMARY:${escI(b.title)}`, ...(b.place ? [`LOCATION:${escI(b.place)}`] : []), "END:VEVENT");
    }
    const RR = (x) => !x.rep ? [] : [`RRULE:${x.rep === "diaria" ? "FREQ=DAILY" : x.rep === "laborables" ? "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR" : x.rep === "semanal" ? "FREQ=WEEKLY" : `FREQ=MONTHLY;BYMONTHDAY=${(x.rday || +x.due.slice(8)) >= 31 ? -1 : x.rday || +x.due.slice(8)}`}`];
    for (const x of tasks) {
      if (x.done || !x.due || (x.due < today() && !x.rep)) continue; n++;
      const desc = [x.monto ? "Pago: " + money(x.monto, x.moneda) : "", x.notes || ""].filter(Boolean).join("\n");
      if (x.time) L.push("BEGIN:VEVENT", `UID:${x.id}@foco`, `DTSTAMP:${stamp}`, `DTSTART:${z(x.due, x.time)}`, `DTEND:${z(x.end ? endDay(x.due, x.time, x.end) : x.due, x.end || fromMin(Math.min(toMin(x.time) + 30, 1439)))}`, ...RR(x), `SUMMARY:${escI((x.monto ? "💰 " : "") + x.title)}`, ...(x.place ? [`LOCATION:${escI(x.place)}`] : []), ...(desc ? [`DESCRIPTION:${escI(desc)}`] : []), "END:VEVENT");
      else L.push("BEGIN:VEVENT", `UID:${x.id}@foco`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${x.due.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${ymd(addDays(parseYmd(x.due), 1)).replace(/-/g, "")}`, ...RR(x), `SUMMARY:${escI((x.monto ? "💰 " : "") + x.title)}`, ...(desc ? [`DESCRIPTION:${escI(desc)}`] : []), "END:VEVENT");
    }
    for (const x of dias) {
      if (!x.yearly && x.date < today()) continue; n++;
      L.push("BEGIN:VEVENT", `UID:${x.id}@foco-dias`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${x.date.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${ymd(addDays(parseYmd(x.date), 1)).replace(/-/g, "")}`, ...(x.yearly ? [`RRULE:FREQ=YEARLY`] : []), `SUMMARY:${escI((KIND[x.kind] ? KIND[x.kind][0] + " " : "") + x.title)}`, "TRANSP:TRANSPARENT", "END:VEVENT");
    }
    L.push("END:VCALENDAR");
    return { text: L.join("\r\n") + "\r\n", n };
  }
  async function exportCalendar() {
    const { text, n } = icsExport();
    if (!n) return toast("Aún no tienes horario ni tareas con fecha para exportar.");
    const blob = new Blob([text], { type: "text/calendar" }), name = `FOCO-agenda-${today()}.ics`;
    let dl = null; try { dl = window.claude && window.claude.use ? await window.claude.use("downloads") : null; } catch (e) {}
    try {
      if (dl) await dl.save({ filename: name, data: blob });
      else if (!window.claude) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
      else throw { code: "unavailable" };
      toast(`Agenda exportada (${n} elemento${n === 1 ? "" : "s"}) 📅`);
    } catch (e) { if (e && e.code === "declined") return; toast("No se pudo descargar aquí. Prueba en la versión instalada."); }
  }
  const REMIND = [["-1", "Sin aviso"], ["0", "A la hora"], ["10", "10 min antes"], ["30", "30 min"], ["60", "1 h antes"], ["1440", "1 día antes"]];
  function eventSheet(o = {}) {
    const due = o.due || calSel || today(), nowR = Math.ceil((new Date().getHours() * 60 + new Date().getMinutes()) / 30) * 30;
    const time = o.time || fromMin(due === today() ? Math.min(nowR, 23 * 60) : 9 * 60), end = o.end || fromMin((toMin(time) + 60) % 1440);
    const wd = parseYmd(due).getDay();
    openSheet("Nuevo evento", `
      <div class="field"><label for="evT">Qué</label><input class="in" id="evT" placeholder="Ej: Reunión con Ana"></div>
      <div class="field"><span class="lbl">Cuándo</span><div class="when-row four"><button type="button" class="wq" data-wq="">Sin fecha</button><button type="button" class="wq" data-wq="${today()}">Hoy</button><button type="button" class="wq" data-wq="${ymd(addDays(new Date(), 1))}">Mañana</button><input class="in" type="date" id="evD" value="${due}" aria-label="Fecha"></div>
        <div class="row2" style="margin-top:6px"><input class="in" type="time" id="evS" value="${time}" aria-label="Desde"><input class="in" type="time" id="evE" value="${end}" aria-label="Hasta"></div>
        <div class="seg durs" style="margin-top:6px">${[[30, "30 min"], [60, "1 h"], [90, "1 h 30"], [120, "2 h"], [180, "3 h"]].map(([m, l]) => `<button type="button" data-dur="${m}">${l}</button>`).join("")}</div>
        <p class="ev-when" id="evWhen"></p></div>
      <details class="more-opts"${false ? " open" : ""}><summary>Más opciones <small>repetir · aviso · lugar · pago</small></summary>
      <div class="field"><span class="lbl">Repetir</span>${segBtns("evr", [["", "Solo este día"], ["diaria", "Cada día"], ["laborables", "Lun a vie"], ["semanal", "Cada semana"], ["mensual", "Cada mes"], ["dias", "Días fijos…"]], "")}
        <div class="seg days" data-seg="evdays" id="evDays" hidden style="margin-top:6px">${WEEK_ORDER.map((d) => `<button type="button" data-v="${d}" aria-pressed="${d === wd}">${DAY1[d]}</button>`).join("")}</div>
        <div class="row2" id="evUntilRow" hidden style="margin-top:6px"><label class="mini-l" for="evU">Hasta el</label><input class="in" type="date" id="evU" aria-label="Repetir hasta"></div></div>
      <div class="field"><span class="lbl">Avisarme</span>${segBtns("evrm", REMIND, "10")}</div>
      <div class="field"><label for="evP">Lugar (opcional)</label><input class="in" id="evP" placeholder="Ej: Oficina, Zoom, Av. Larco 123"></div>
      <div class="field"><span class="lbl">¿Es un pago? (opcional)</span><div class="row2"><input class="in" id="evM" aria-label="Monto" type="number" inputmode="decimal" step="0.01" min="0" placeholder="Monto, ej: 120"><select class="in" id="evMon"><option value="PEN">S/ soles</option><option value="USD">US$ dólares</option></select></div></div>
      </details>
      <p class="muted" id="evMsg" style="font-size:13px;margin:0"></p>
      <div class="actions"><button class="btn" type="button" id="evCancel">Cancelar</button><button class="btn primary" type="button" id="evSave">Agendar</button></div>`, () => {
      const root = $("sheetBody"); bindSeg(root, "evrm"); bindSeg(root, "evdays", true);
      const wqSync = () => { root.querySelectorAll("[data-wq]").forEach((b) => b.classList.toggle("on", b.dataset.wq === $("evD").value)); const nd = !$("evD").value; $("evS").closest(".row2").hidden = nd; root.querySelector(".durs").hidden = nd; if (nd) $("evWhen").textContent = "🗃 Sin fecha · queda como tarea en Listas hasta que le pongas día"; };
      root.querySelector(".when-row").addEventListener("click", (e) => { const b = e.target.closest("[data-wq]"); if (!b) return; $("evD").value = b.dataset.wq; $("evD").dispatchEvent(new Event("change")); buzz(6); });
      $("evD").addEventListener("change", wqSync); wqSync();
      const upd = () => {
        const d = $("evD").value, rep = segVal(root, "evr") || "", s0 = $("evS").value, e0 = $("evE").value;
        const dd = d ? parseYmd(d) : null, clash = d && s0 ? clashWith({ id: "_new", due: d, time: s0, end: e0 && e0 !== s0 ? e0 : null }) : null;
        $("evWhen").innerHTML = dd ? `📅 ${cap1(DAYS[dd.getDay()])} ${dd.getDate()} de ${MONTHS[dd.getMonth()]}${s0 ? ` · ${s0}${e0 && e0 !== s0 ? "–" + e0 + ` (${durTxt((toMin(e0) - toMin(s0) + 1440) % 1440)})${e0 < s0 ? ` · termina mañana a las ${e0} 🌙` : ""}` : ""}` : ""}${rep === "dias" ? " · cada semana en los días marcados" : rep ? " · " + REP_LABEL[rep].toLowerCase() : " · solo ese día"}${clash ? `<br><span class="warn">⚠ Choca con ${esc(clash.title)} (${fromMin(clash.s)}–${clash.endTxt || fromMin(clash.e)}). Se guardará igual; tú decides si mueves algo.</span>` : ""}` : "";
      };
      bindSeg(root, "evr", false, (v) => { $("evDays").hidden = v !== "dias"; $("evUntilRow").hidden = v !== "dias"; if (v === "dias") { const w = parseYmd($("evD").value || today()).getDay(); if (!segVals(root, "evdays").length) root.querySelector(`[data-seg="evdays"] [data-v="${w}"]`).setAttribute("aria-pressed", "true"); } upd(); });
      root.querySelector(".durs").addEventListener("click", (e) => { const b = e.target.closest("[data-dur]"); if (!b) return; if (!$("evS").value) $("evS").value = time; durM = +b.dataset.dur; $("evE").value = fromMin((toMin($("evS").value) + durM) % 1440); buzz(6); upd(); });
      ["evD", "evS", "evE"].forEach((k) => $(k).addEventListener("change", upd));
      // moving the start keeps the length; the end may land after midnight (next day)
      let durM = (toMin(end) - toMin(time) + 1440) % 1440 || 60;
      $("evE").addEventListener("change", () => { if ($("evS").value && $("evE").value) durM = (toMin($("evE").value) - toMin($("evS").value) + 1440) % 1440 || durM; });
      $("evS").addEventListener("change", () => { if ($("evS").value) $("evE").value = fromMin((toMin($("evS").value) + durM) % 1440); upd(); });
      upd(); $("evD").addEventListener("change", wqSync); wqSync(); setTimeout(() => $("evT").focus(), 300);
      $("evCancel").onclick = closeSheet;
      $("evT").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("evSave").click(); } });
      $("evSave").onclick = async () => {
        const title = $("evT").value.trim(), d = $("evD").value, s0 = $("evS").value, e0 = $("evE").value, rep = segVal(root, "evr") || "";
        if (!title) { $("evT").focus(); $("evMsg").textContent = "Escribe qué es."; return; }
        if (!d && rep) { $("evMsg").textContent = "Para repetir, elige una fecha de inicio."; return; }
        if (s0 && e0 && e0 === s0) { $("evMsg").textContent = "La hora de fin no puede ser igual a la de inicio."; return; }
        const remind = +(segVal(root, "evrm") || 10), list = null, place = $("evP").value.trim();
        if (rep === "dias") {
          const days = segVals(root, "evdays").map(Number); if (!days.length) { $("evMsg").textContent = "Marca al menos un día."; return; }
          if (!s0 || !e0) { $("evMsg").textContent = "Pon hora de inicio y de fin."; return; }
          const until = $("evU").value && $("evU").value >= d ? $("evU").value : "";
          const item = { id: uid("b"), title: cap1(title), days, start: s0, end: e0, place, color: list ? listColor(list) : COLORS[blocks.length % COLORS.length], skip: [], from: d, until };
          await store.setBlocks([...blocks, item]); closeSheet(); buzz(12);
          return toast(`Agregado a tu horario: ${WEEK_ORDER.filter((x) => days.includes(x)).map((x) => DAY1[x]).join(" ")} ${s0}–${e0} ✓`);
        }
        const mm = parseFloat($("evM").value);
        const x = { id: uid("t"), title: cap1(title), kind: mm > 0 ? "pago" : d && s0 ? "evento" : "", list, monto: mm > 0 ? Math.round(mm * 100) / 100 : null, moneda: $("evMon").value, due: d || null, time: d && s0 ? s0 : null, end: d && s0 && e0 ? e0 : null, place, remind, prio: false, rep, done: false, created: Date.now(), notes: "", sub: [] };
        await store.setTask(x); closeSheet(); buzz(12); if (d) calSel = d;
        const cl = d ? clashTxt(x) : ""; toast(d ? `Agendado: ${nice(d).toLowerCase()}${s0 ? " " + s0 : ""}${cl}` : "Guardado sin fecha ✓", () => store.delTask(x.id.startsWith("t_") ? x.id : tasks.find((z) => z.created === x.created && z.title === x.title)?.id || x.id));
      };
    });
  }
  function horarioSheet() {
    const rows = WEEK_ORDER.map((d) => [d, blocks.filter((b) => b.days.includes(d)).sort((a, b) => a.start.localeCompare(b.start))]).filter(([, l]) => l.length);
    openSheet("Mi horario", `<p class="muted" style="margin:0 0 12px;font-size:13.5px">Tus actividades fijas de cada semana (clases, trabajo, gym…). Aparecen solas en tu agenda y te aviso 10 min antes si activas los recordatorios.</p>
      ${rows.length ? rows.map(([d, l]) => `<div class="hz-day"><b>${cap1(DAYS[d])}</b>${l.map((b) => `<button type="button" class="hz-row" data-blk="${esc(b.id)}" style="--ec:${b.color}"><span>${b.start}–${b.end}</span><b>${esc(b.title)}</b>${b.place ? `<small>${esc(b.place)}</small>` : ""}</button>`).join("")}</div>`).join("") : `<div class="card empty">Aún no tienes bloques fijos.<br>Agrega tus clases, tu horario de trabajo o tu gym.</div>`}
      <button class="btn primary" type="button" data-newblk="1" style="width:100%;margin-top:12px">+ Agregar actividad fija</button>
      <button class="btn" type="button" data-ics="1" style="width:100%;margin-top:8px">📅 Exportar a Google Calendar / iPhone</button>
      <p class="muted" style="font-size:12px;margin:8px 2px 0">Descarga un archivo .ics con tu horario fijo y tus tareas con fecha. Ábrelo y tu calendario lo importa.</p>`);
  }
  function blockSheet(id, onDay) {
    const b = id ? blocks.find((x) => x.id === id) : { title: "", days: [parseYmd(calSel || today()).getDay()], start: "08:00", end: "10:00", place: "", color: COLORS[blocks.length % COLORS.length], skip: [], from: "", until: "" };
    if (!b) return; let color = b.color;
    const od = onDay ? parseYmd(onDay) : null, skips = (b.skip || []).filter((d) => d >= today()).sort();
    openSheet(id ? "Editar actividad fija" : "Nueva actividad fija", `${id && od ? `<div class="once"><div><b>${cap1(DAYS[od.getDay()])} ${od.getDate()} de ${MONTHS[od.getMonth()]}</b><small>${esc(b.title)} · ${b.start}–${b.end}</small></div><button class="btn" type="button" id="bkSkip">Cancelar solo este día</button></div><p class="muted" style="font-size:12.5px;margin:-4px 2px 12px">Lo de abajo cambia <b>todas</b> las semanas.</p>` : ""}
      <div class="field"><label for="bkT">Qué es</label><input class="in" id="bkT" value="${esc(b.title)}" placeholder="Ej: Clase de Cálculo, Trabajo, Gym"></div>
      <div class="field"><span class="lbl">Qué días</span><div class="seg days" data-seg="bdays">${WEEK_ORDER.map((d) => `<button type="button" data-v="${d}" aria-pressed="${b.days.includes(d)}">${DAY1[d]}</button>`).join("")}</div>
        <div class="seg" style="margin-top:6px"><button type="button" data-preset="1,2,3,4,5">Lun a vie</button><button type="button" data-preset="1,3,5">L · X · V</button><button type="button" data-preset="2,4">M · J</button><button type="button" data-preset="6,0">Fin de semana</button></div></div>
      <div class="field"><span class="lbl">Horario</span><div class="row2"><input class="in" type="time" id="bkS" value="${esc(b.start)}" aria-label="Desde"><input class="in" type="time" id="bkE" value="${esc(b.end)}" aria-label="Hasta"></div></div>
      ${skips.length ? `<div class="field"><span class="lbl">Días cancelados</span><div class="seg">${skips.map((d) => `<button type="button" data-unskip="${d}">${parseYmd(d).getDate()} ${MONTHS[parseYmd(d).getMonth()].slice(0, 3)} ✕</button>`).join("")}</div><small class="muted" style="font-size:12px">Toca uno para volver a activarlo.</small></div>` : ""}
      <details class="more-opts"${b.from || b.until || b.place ? " open" : ""}><summary>Más opciones <small>lugar · color · desde/hasta qué fecha</small></summary>
      <div class="field"><span class="lbl">Vigencia (opcional)</span><div class="row2"><input class="in" type="date" id="bkF" value="${esc(b.from || "")}" aria-label="Desde la fecha"><input class="in" type="date" id="bkU" value="${esc(b.until || "")}" aria-label="Hasta la fecha"></div><small class="muted" style="font-size:12px">Ej: tu semestre. Vacío = siempre.</small></div>
      <div class="field"><label for="bkP">Lugar (opcional)</label><input class="in" id="bkP" value="${esc(b.place || "")}" placeholder="Ej: Aula 204, Oficina, Zoom"></div>
      <div class="field"><span class="lbl">Color</span><div class="colors" id="bkC">${COLORS.map((c) => `<button type="button" data-c="${c}" style="--c:${c}" aria-pressed="${c === color}" aria-label="Color"></button>`).join("")}</div></div>
      </details>
      <p class="muted" id="bkMsg" style="font-size:13px;margin:0"></p>
      <div class="actions">${id ? `<button class="btn danger" type="button" id="bkDel">Eliminar</button>` : `<button class="btn" type="button" id="bkBack">Volver</button>`}<button class="btn primary" type="button" id="bkSave">${id ? "Guardar" : "Agregar"}</button></div>`, () => {
      const root = $("sheetBody"); bindSeg(root, "bdays", true);
      root.querySelectorAll("[data-preset]").forEach((p) => p.addEventListener("click", () => { const v = p.dataset.preset.split(","); root.querySelectorAll('[data-seg="bdays"] button').forEach((x) => x.setAttribute("aria-pressed", String(v.includes(x.dataset.v)))); buzz(6); }));
      $("bkC").onclick = (e) => { const x = e.target.closest("button"); if (!x) return; color = x.dataset.c; $("bkC").querySelectorAll("button").forEach((y) => y.setAttribute("aria-pressed", String(y === x))); };
      if (!id) setTimeout(() => $("bkT").focus(), 300);
      if ($("bkBack")) $("bkBack").onclick = horarioSheet;
      if ($("bkSkip")) $("bkSkip").onclick = async () => { await store.setBlocks(blocks.map((x) => (x.id === id ? { ...x, skip: [...new Set([...(x.skip || []), onDay])] } : x))); closeSheet(); buzz(12); toast(`${b.title} cancelado solo el ${od.getDate()} de ${MONTHS[od.getMonth()]}`, () => store.setBlocks(blocks.map((x) => (x.id === id ? { ...x, skip: (x.skip || []).filter((d) => d !== onDay) } : x)))); };
      root.querySelectorAll("[data-unskip]").forEach((u) => u.addEventListener("click", async () => { await store.setBlocks(blocks.map((x) => (x.id === id ? { ...x, skip: (x.skip || []).filter((d) => d !== u.dataset.unskip) } : x))); toast("Día reactivado ✓"); blockSheet(id, onDay); }));
      $("bkSave").onclick = async () => {
        const title = $("bkT").value.trim(), days = segVals(root, "bdays").map(Number), start = $("bkS").value, end = $("bkE").value;
        if (!title) { $("bkT").focus(); return; } if (!days.length) { $("bkMsg").textContent = "Elige al menos un día."; return; } if (!start || !end || end === start) { $("bkMsg").textContent = "La hora de fin tiene que ser después del inicio."; return; }
        const from = $("bkF").value || "", until = $("bkU").value || "";
        if (from && until && until < from) { $("bkMsg").textContent = "La fecha final tiene que ser después de la inicial."; return; }
        const item = { id: id || uid("b"), title: cap1(title), days, start, end, place: $("bkP").value.trim(), color, skip: (b.skip || []), from, until };
        await store.setBlocks(id ? blocks.map((x) => (x.id === id ? item : x)) : [...blocks, item]); buzz(12); toast(id ? "Horario actualizado ✓" : "Agregado a tu horario ✓"); horarioSheet();
      };
      if ($("bkDel")) { let armed = false; $("bkDel").onclick = async () => { if (!armed) { armed = true; $("bkDel").textContent = "¿Seguro? Toca otra vez"; return; } await store.setBlocks(blocks.filter((x) => x.id !== id)); toast("Eliminado de tu horario"); horarioSheet(); }; }
    });
  }
  // where a repeating task will fall (shown in the month, never saved: no duplicates)
  function repHits(x, d) {
    if (!x.rep || x.done || !x.due || d <= x.due) return false;
    const D = parseYmd(d), wd = D.getDay();
    if (x.rep === "diaria") return true;
    if (x.rep === "laborables") return wd > 0 && wd < 6;
    if (x.rep === "semanal") return wd === parseYmd(x.due).getDay();
    if (x.rep === "mensual") { const want = x.rday || +x.due.slice(8); return D.getDate() === Math.min(want, daysIn(D.getFullYear(), D.getMonth())); }
    return false;
  }
  function viewMes() {
    const y = calMonth.getFullYear(), m = calMonth.getMonth(), t = today();
    const first = new Date(y, m, 1), startOff = (first.getDay() + 6) % 7, start = addDays(first, -startOff);
    const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
    const dayTasks = tasks.filter((x) => x.due === calSel).sort(sortTasks);
    const dayHabs = habits.filter((h) => isScheduled(h, calSel));
    const sd = parseYmd(calSel);
    const monthPend = tasks.filter((x) => !x.done && x.due && x.due.startsWith(`${y}-${pad(m + 1)}`)).length;
    const upcoming = tasks.filter((x) => !x.done && x.due && x.due > t && x.due <= ymd(addDays(new Date(), 7)) && x.due !== calSel).sort(sortTasks).slice(0, 6);
    return `<div class="view agenda">
      <div class="ag-cal">
      ${agToolbar()}
      <p class="ag-sub">${monthPend ? `${monthPend} tarea${monthPend === 1 ? "" : "s"} pendiente${monthPend === 1 ? "" : "s"} este mes` : "Nada pendiente este mes"}<span class="ag-tip"> · Arrastra una tarea a otro día para moverla</span></p>
      <p class="cal-key"><span><i></i>Tarea</span><span><i class="e"></i>Con hora</span><span><i class="m"></i>Pago</span><span><i class="r"></i>Se repite</span><span><i class="h"></i>Hábito hecho</span></p>
      <div class="cal">${WEEK_ORDER.map((d) => `<span class="dn">${DAY1[d]}</span>`).join("")}${cells.map((d) => {
        const s2 = ymd(d), list = tasks.filter((x) => x.due === s2 && !x.done).sort(sortTasks), n = list.length, hd = habits.some((h) => doneOn(h, s2));
        const proj = d.getMonth() === m ? tasks.filter((x) => repHits(x, s2)) : [];
        const pv = list.slice(0, 2).map((x) => `<span class="pv${x.monto ? " pay" : ""}" style="--lc:${x.monto ? "var(--amber)" : listColor(x.list)}">${x.time ? `<em>${esc(x.time)}</em> ` : ""}${x.monto ? "💰 " : ""}${esc(x.title)}</span>`).join("") + proj.slice(0, Math.max(0, 2 - n)).map((x) => `<span class="pv proj" style="--lc:${x.monto ? "var(--amber)" : listColor(x.list)}">↻ ${esc(x.title)}</span>`).join("") + (n > 2 ? `<span class="pv more">+${n - 2} más</span>` : "");
        return `<button class="day${d.getMonth() !== m ? " other" : ""}${s2 === t ? " today" : ""}${s2 === calSel ? " sel" : ""}${s2 < t ? " past" : ""}" type="button" data-sel="${s2}" style="--load:${Math.min(n, 4)}" aria-label="${d.getDate()} de ${MONTHS[d.getMonth()]}${n ? `, ${n} tareas` : ""}"><span class="dnum">${d.getDate()}${diasOn(s2).length ? `<i class="dmark" title="${esc(diasOn(s2).map((x) => x.title).join(", "))}">${KIND[diasOn(s2)[0].kind] ? KIND[diasOn(s2)[0].kind][0] : "⭐"}</i>` : ""}</span><span class="dots">${list.slice(0, 3).map((x) => `<i class="${x.monto ? "m" : x.time ? "e" : ""}"></i>`).join("")}${proj.length && n < 3 ? `<i class="r${proj.some((x) => x.monto) ? " m" : ""}"></i>` : ""}${hd ? `<i class="h"></i>` : ""}</span><span class="pvs">${pv}</span></button>`;
      }).join("")}</div></div>
      <div class="ag-day">
      <section class="tasks"><h3>${cap1(DAYS[sd.getDay()])} ${sd.getDate()} de ${MONTHS[sd.getMonth()]}<span class="n">${dayTasks.length + blocksOn(calSel).length}</span><button class="lnk" type="button" data-dayview="${calSel}">Ver horario →</button></h3>
        ${(() => {
          const R = [...blocksOn(calSel).map((b) => ({ h: b.start, html: `<button type="button" class="filab" data-blk="${esc(b.id)}" data-bday="${calSel}" style="--ec:${b.color}"><i></i><span><b>${esc(b.title)}</b><small>${esc(b.place || "Horario fijo")}</small></span><span class="t-hr">${b.start}<small>${b.end}</small></span></button>` })), ...dayTasks.map((x) => ({ h: x.done ? "99" : x.time || "98", html: taskRow(x, true) }))].sort((a, b) => a.h.localeCompare(b.h));
          return R.length ? `<div class="caja">${R.map((x) => x.html).join("")}</div>` : `<div class="card empty">Nada para este día. Lo que escribas abajo se guarda para el <b>${sd.getDate()} de ${MONTHS[sd.getMonth()]}</b>.</div>`; })()}</section>
      ${dayHabs.length ? `<section style="display:grid;gap:10px"><h3>Hábitos ese día</h3><div class="hab-strip">${dayHabs.map((h) => { const on = doneOn(h, calSel); return `<button class="hab-bub${on ? " on" : ""}" type="button" data-hab="${esc(h.id)}" data-day="${calSel}" style="--hc:${h.color}" ${calSel > today() ? "disabled" : ""}><span class="c">${esc(h.emoji)}</span><span>${esc(h.name)}</span></button>`; }).join("")}</div></section>` : ""}
      ${upcoming.length ? `<section class="tasks"><h3>Próximos 7 días<span class="n">${upcoming.length}</span></h3>${upcoming.map(taskRow).join("")}</section>` : ""}
      </div>
    </div>`;
  }
  function sideCard() {
    const S = todayStats(), L = xpInfo(), t = today(), nowHM = `${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`;
    const pend = tasks.filter((x) => isTodo(x) && !x.done && x.due && x.due <= t).sort((a, b) => (a.time ? (a.time >= nowHM ? 0 : 1) : 2) - (b.time ? (b.time >= nowHM ? 0 : 1) : 2) || sortTasks(a, b));
    const nowM2 = new Date().getHours() * 60 + new Date().getMinutes();
    const nb = blocksOn(t).filter((b) => toMin(b.end) > nowM2).sort((a, b) => a.start.localeCompare(b.start))[0];
    const nbFirst = nb && (!pend[0] || !pend[0].time || pend[0].due < t ? toMin(nb.start) - nowM2 < 120 : nb.start <= pend[0].time);
    const nx = pend[0], best = habits.map((h) => [h, streak(h)]).sort((a, b) => b[1] - a[1])[0];
    const c = 2 * Math.PI * 22;
    return `<div class="side-card" aria-label="Resumen de tu día">
      <div class="sc-top"><svg viewBox="0 0 54 54" class="sc-ring"><circle cx="27" cy="27" r="22" class="trk"/><circle cx="27" cy="27" r="22" class="val" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - S.pct / 100)).toFixed(1)}"/></svg><span class="sc-pct">${S.pct}%</span>
        <div><b>Tu día</b><small>${S.done}/${S.total} listo${S.focus ? ` · ⏱ ${S.focus} min` : ""}</small></div></div>
      ${nbFirst ? `<button class="sc-next" type="button" data-blk="${esc(nb.id)}"><small>${toMin(nb.start) <= nowM2 ? "Ahora" : "Siguiente"}</small><b>${esc(nb.title)}</b><span>🗓 ${nb.start}–${nb.end}${nb.place ? " · " + esc(nb.place) : ""}</span></button>` : nx ? `<button class="sc-next" type="button" data-edit="${esc(nx.id)}"><small>Siguiente</small><b>${esc(nx.title)}</b><span>${nx.due < t ? "⚠ Atrasada" : nx.time ? "🕒 " + esc(nx.time) : "Hoy"}</span></button>` : `<div class="sc-next done"><small>Siguiente</small><b>Todo al día ✓</b></div>`}
      <div class="sc-row">${best && best[1] ? `<span>🔥 ${best[1]} · ${esc(best[0].name)}</span>` : `<span>🔥 Sin racha aún</span>`}</div>
      <button class="lvl" type="button" data-progress="1"><span class="lv-b">Nv ${L.lvl}</span><span class="lv-bar"><i style="width:${L.pct}%"></i></span></button>
      <button class="btn primary sc-focus" type="button" data-focus="1">⏱ Modo foco</button>
      <p class="sc-keys">Atajos: <kbd>N</kbd> nueva · <kbd>/</kbd> buscar · <kbd>Ctrl K</kbd> todo · <kbd>1</kbd>–<kbd>6</kbd> secciones</p>
    </div>`;
  }
  function renderTabs() {
    const late = tasks.filter((x) => isTodo(x) && !x.done && x.due && x.due <= today()).length;
    const tab = ([k, n]) => `<button class="tab t-${k}" type="button" data-view="${k}" data-sec="${k}"${view === k ? ' aria-current="page"' : ""}>${svgI(k, 1.9)}<span class="tl">${n}</span><span class="tab-sub">${store ? esc(secPreview(k)) : ""}</span>${k === "hoy" && late ? `<span class="badge">${late}</span>` : ""}</button>`;
    $("tabs").innerHTML = `<button class="pal-btn" type="button" data-palette="1">${svgI("search")}<span>Buscar o crear…</span><kbd>Ctrl K</kbd></button>` +
      SECTIONS.slice(0, 2).map(tab).join("") + `<button class="tab dock-plus" type="button" data-palette="1" aria-label="Buscar o crear">${svgI("plus", 2.6)}</button>` + SECTIONS.slice(2).map(tab).join("") +
      `<button class="tab t-more${["avisos", "habitos", "fechas"].includes(view) ? " on" : ""}" type="button" data-sections="1">${svgI("grid", 1.9)}<span class="tl">Más</span></button>` + (store ? sideCard() : "");
  }
  function render(keep) {
    const main = $("main"), top = keep ? main.scrollTop : 0;
    if (!keep) { lastPct = 0; lastLv = 0; }
    document.getElementById("app").dataset.sec = view;
    main.innerHTML = view === "hoy" ? viewHoy() : view === "listas" ? viewListas() : view === "habitos" ? viewHabitos() : view === "fechas" ? viewFechas() : view === "avisos" ? viewAvisos() : viewAgenda();
    if (keep) { main.scrollTop = top; main.querySelector(".view").style.animation = "none"; main.querySelector(".view").classList.add("still"); }
    renderTabs(); preview(); window.parent.NIDO.vistaFoco(view);
    if (view === "hoy") animHero();
    if (!keep && view === "agenda" && agView !== "mes") { const tgt = main.querySelector(".tl-now") || main.querySelector(".ev") ; const col = main.querySelector(".tl-col"); if (col) { const hp = HP(), h0 = +col.dataset.h0, ref = tgt ? tgt.offsetTop : (8 - h0) * hp; const wrap = main.querySelector(".tl"); main.scrollTop = Math.max(0, wrap.offsetTop + ref - 120); } }
    checkLevel();
    const h = new Date().getHours();
    const nm = (ls.get("foco-name", "") || userName).trim();
    const nice2 = nm ? nm.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (a, b, c) => b + c.toUpperCase()) : "";
    $("hello").textContent = (h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches") + (nice2 ? ", " + nice2 : "");
    $("qaIn").placeholder = view === "fechas" ? "Ej: cumple de Ana el 20/12" : view === "listas" && openList && listOf(openList) ? `Agregar a ${listOf(openList).name}…` : view === "agenda" ? `Agregar para el ${parseYmd(calSel).getDate()}…` : innerWidth < 700 ? "Ej: pagar luz mañana 6pm" : "Nueva tarea: “pagar luz mañana 6pm #casa !”";
  }

  // ---------- quick add ----------
  function preview() {
    const v = $("qaIn").value.trim(), box = $("qaPrev");
    if (!v) { box.innerHTML = ""; return; }
    const p = parseQuick(v, view === "agenda" ? calSel : null), chips = [];
    const D = diaFromText(v, p);
    if (D) { box.innerHTML = D.err ? `<span class="chip warn">⚠ ${esc(D.err)}</span>` : `<span class="chip d">${KIND[D.item.kind][0]} ${esc(KIND[D.item.kind][1])} · ${esc(nice(D.item.date))}${D.item.yearly ? " · cada año" : ""}</span>`; return; }
    const due = p.due || (view === "agenda" ? calSel : null);
    const sl = !p.time && agSlot && view === "agenda" ? agSlot : null;
    if (due || sl) chips.push(`<span class="chip d">📅 ${esc(nice((sl && sl.due) || due))}${p.time ? " · " + esc(timeTxt(p)) : sl ? " · " + esc(sl.time) + "–" + esc(sl.end) : ""}</span>`);
    const L = p.list ? listOf(p.list) : (view === "listas" && openList ? listOf(openList) : null);
    if (L) chips.push(`<span class="chip l" style="--lc:${L.color}">${esc(L.emoji)} ${esc(L.name)}</span>`);
    if (p.listNew) chips.push(`<span class="chip l">＋ lista nueva “${esc(p.listNew)}”</span>`);
    if (p.prio) chips.push(`<span class="chip p">★ Importante</span>`);
    if (p.urg) chips[chips.length - 1] = `<span class="chip p urg">🔥 Urgente</span>`;
    if (p.rep) chips.push(`<span class="chip d">🔁 ${esc(REP_LABEL[p.rep])}${p.rep === "mensual" && p.rday ? " · día " + p.rday + (p.rday > 28 ? " (o el último)" : "") : ""}</span>`);
    if (p.night) chips.push(`<span class="chip d">🌙 Termina al día siguiente</span>`);
    if (p.dur) chips.push(`<span class="chip d">⏱ ${esc(durTxt(p.dur))}</span>`);
    if (p.guess && p.time) chips.push(`<span class="chip warn">¿${esc(p.time)}? Escribe am o pm para estar seguros</span>`);
    if (p.monto) chips.push(`<span class="chip m">💰 ${esc(money(p.monto, p.moneda))}</span>`);
    const cx = (due || (sl && sl.due)) && (p.time || sl) ? clashWith({ id: "_new", due: (sl && sl.due) || due, time: p.time || sl.time, end: p.time ? p.end : sl.end }) : null;
    if (cx) chips.push(`<span class="chip warn">⚠ Choca con ${esc(cx.title)} (${fromMin(cx.s)}${cx.open ? "" : "–" + (cx.endTxt || fromMin(cx.e))})</span>`);
    if (p.bad) chips.unshift(`<span class="chip bad">⚠ ${esc(p.bad)}</span>`);
    box.innerHTML = chips.join("");
  }
  // "cumpleaños de Ana el 20/12" (anywhere) or anything typed in Fechas → an important day, not a task
  const DIA_RX = /^(cumple(años|anos)?|aniversario)\b/i;
  function diaFromText(text, p) {
    if (view !== "fechas" && !(DIA_RX.test(text.trim()) && p.due)) return null;
    if (!p.due) return { err: "Pon la fecha, por ejemplo: “cumpleaños de Ana el 20/12”" };
    const title = cap1((p.title || text).trim()), t = norm(title);
    const kind = /cumple/.test(t) ? "cumple" : /aniversario/.test(t) ? "aniv" : /entrega|examen|parcial|exposicion|sustentacion|tesis|final/.test(t) ? "entrega" : /feriado/.test(t) ? "feriado" : "otro";
    return { item: { id: uid("d"), title, date: p.due, yearly: kind === "cumple" || kind === "aniv" || kind === "feriado", kind } };
  }
  async function quickAdd(text) {
    const p = parseQuick(text, view === "agenda" ? calSel : null);
    // never save a date or hour that does not exist: give the text back to fix it
    if (p.bad) { $("qaIn").value = text; preview(); buzz([30, 40, 30]); return toast(`⚠ ${p.bad}. Corrígelo y envía otra vez.`); }
    const D = diaFromText(text, p);
    if (D && D.err) { $("qaIn").value = text; preview(); buzz([30, 40, 30]); return toast(`⚠ ${D.err}`); }
    if (D) { await store.setDias([...dias, D.item]); buzz(10); if (view === "fechas") render(true); return toast(`${KIND[D.item.kind][0]} ${D.item.title} · ${nice(D.item.date).toLowerCase()} · guardado en Fechas ✓`); }
    if (false) { $("qaIn").value = text; preview(); buzz([30, 40, 30]); return toast("⚠ Pon el monto, por ejemplo: “luz 120 soles el 15”"); }
    if (!p.title) return toast("Escribe qué tienes que hacer.");
    let list = p.list || (view === "listas" && openList && !String(openList).startsWith("@") ? openList : null);
    if (!p.due && view === "listas" && openList === "@hoy") p.due = today();
    if (!p.due && view === "listas" && openList === "@semana") p.due = ymd(addDays(new Date(), 1));
    if (view === "listas" && openList === "@prio") p.prio = true;
    if (p.monto) { list = null; p.listNew = null; }
    if (p.listNew) { const L = { id: uid("l"), name: p.listNew, emoji: "📝", color: COLORS[lists.length % COLORS.length] }; await saveLists([...lists, L]); list = L.id; }
    const due = p.due || (view === "agenda" ? calSel : (view === "hoy" && !list ? today() : null));
    const sl = !p.time && agSlot && view === "agenda" ? agSlot : null;
    const xDue = sl ? sl.due : due, xTime = sl ? sl.time : p.time;
    const x = { id: uid("t"), title: p.title, kind: p.monto ? "pago" : view === "agenda" && xDue && xTime ? "evento" : "", list, monto: p.monto || null, moneda: p.moneda || "PEN", due: sl ? sl.due : due, time: sl ? sl.time : p.time, end: sl ? sl.end : p.end || null, prio: p.prio, urg: !!p.urg, rep: p.rep, rday: p.rday || null, dur: p.dur || null, done: false, created: Date.now(), notes: "", sub: [] };
    agSlot = null;
    await store.setTask(x); buzz(8);
    const cl = clashTxt(x);
    toast(cl ? `Agregada${cl}` : `${isPago(x) ? "Pago guardado en Pagos" : isEvento(x) ? "Agendado" : "Agregada"}${x.due ? " para " + nice(x.due).toLowerCase() : ""}${x.time ? " a las " + x.time : ""}${x.end && x.time && x.end < x.time ? " (termina mañana " + x.end + ")" : ""}${list ? " en " + listOf(list).name : ""} ✓`);
  }

  // ---------- actions ----------
  async function toggleTask(id, el) {
    const x = tasks.find((t) => t.id === id); if (!x) return;
    const done = !x.done, before = todayStats().pct;
    if (done) blip("done");
    if (done && el) { const r = el.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + r.height / 2, 14); buzz(15); }
    let spawned = null;
    if (done && x.rep && !x.next) {
      // repeating task: create the next one right away. Its id comes from the series and the date,
      // so two devices completing the same task offline produce the same next task, never two.
      const bare = (i) => String(i).replace(/^t_/, ""), series = x.series || bare(x.id);
      let nd = nextDue(x.due || today(), x.rep, x.rday);
      // a late habit-like task jumps to today or later; a payment keeps every month it owes
      if (!x.monto) { let guard = 0; while (nd && nd < today() && guard++ < 400) nd = nextDue(nd, x.rep, x.rday); }
      const sid = series + "-" + nd.replace(/-/g, ""), have = tasks.find((t) => bare(t.id) === sid);
      spawned = have || { ...x, id: sid, series, due: nd, done: false, doneAt: null, created: Date.now(), sub: (x.sub || []).map((s) => ({ t: s.t, d: false })), next: null, fmin: 0, top: null, status: "" };
      if (!have) await store.setTask(spawned);
    }
    if (!done && x.next) { const n = tasks.find((t) => t.id === x.next || t.id === "t_" + x.next); if (n && !n.done) await store.delTask(n.id); }
    await store.setTask({ ...x, done, doneAt: done ? new Date().toISOString() : null, next: spawned ? spawned.id : done ? x.next : null });
    dayCheck(before);
    if (done) toast(spawned ? `✓ Hecha · la próxima es ${nice(spawned.due).toLowerCase()}` : "Tarea completada ✓", async () => { if (spawned) { const n = tasks.find((t) => t.id === spawned.id || t.id === "t_" + spawned.id); if (n) await store.delTask(n.id); } await store.setTask({ ...x, done: false, doneAt: null, next: null }); });
  }
  async function postpone(id) {
    const x = tasks.find((t) => t.id === id); if (!x || x.done) return;
    const from = x.due && x.due > today() ? x.due : today();
    const due = ymd(addDays(parseYmd(from), 1));
    buzz(10); await store.setTask({ ...x, due });
    toast(`Pasada a ${nice(due).toLowerCase()} ↷`, () => store.setTask({ ...x }));
  }
  async function toggleHabit(id, day, el) {
    const h = habits.find((x) => x.id === id); if (!h || day > today()) return;
    const log = { ...(h.log || {}) }; const on = !log[day], before = todayStats().pct;
    if (on) log[day] = true; else delete log[day];
    if (on) blip("done");
    await store.setHabit({ ...h, log });
    if (day === today()) dayCheck(before);
    if (on) { buzz(15); if (el) { const r = el.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + r.height / 2, 18); } const s = streak({ ...h, log }); if (s > 1 && day === today()) toast(`🔥 ¡${s} días seguidos con ${h.name}!`); }
  }
  async function saveLists(next) { lists = next; await store.setLists(next); }
  function toast(text, undo, ms = 3200) {
    document.querySelectorAll(".toast").forEach((t) => t.remove()); clearTimeout(undoT);
    const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status");
    const sp = document.createElement("span"); sp.textContent = text; t.append(sp);
    if (undo) { const b = document.createElement("button"); b.type = "button"; b.textContent = "Deshacer"; b.onclick = () => { undo(); t.remove(); }; t.append(b); }
    document.body.append(t); undoT = setTimeout(() => t.remove(), ms); if (ms > 3200) { t.classList.add("remind"); t.onclick = (e) => { if (!e.target.closest("button")) t.remove(); }; }
  }
  function confetti(x, y, n = 16) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = document.createElement("div"); layer.className = "confetti"; layer.style.left = x + "px"; layer.style.top = y + "px";
    for (let i = 0; i < n; i++) { const b = document.createElement("i"); const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 60;
      b.style.setProperty("--x", Math.cos(a) * d + "px"); b.style.setProperty("--y", Math.sin(a) * d + 20 + "px"); b.style.setProperty("--r", Math.random() * 540 + "deg"); b.style.background = CHISPA[i % 5]; layer.append(b); }
    document.body.append(layer); setTimeout(() => layer.remove(), 1100);
  }


  // ---------- dynamic layer: hero animation, XP, mood, celebrations, dice, long-press ----------
  function animHero() {
    const main = $("main"), v = main.querySelector(".ring .val"), pn = main.querySelector(".pn"), lb = main.querySelector(".dayhead .lv-bar i");
    if (lb) { const to = parseFloat(lb.style.width) || 0, from = lastLv; lastLv = to; if (from !== to) { lb.style.transition = "none"; lb.style.width = from + "%"; lb.getBoundingClientRect(); lb.style.transition = ""; requestAnimationFrame(() => (lb.style.width = to + "%")); } }
    if (!v || !pn) return;
    const to = +pn.textContent, from = lastPct; lastPct = to; if (from === to || reduced()) return;
    const c = 2 * Math.PI * 40;
    v.style.transition = "none"; v.setAttribute("stroke-dashoffset", (c * (1 - from / 100)).toFixed(1)); v.getBoundingClientRect(); v.style.transition = "";
    requestAnimationFrame(() => v.setAttribute("stroke-dashoffset", (c * (1 - to / 100)).toFixed(1)));
    const t0 = performance.now();
    const step = (now) => { const k = Math.min(1, (now - t0) / 650), e = 1 - Math.pow(1 - k, 3); pn.textContent = Math.round(from + (to - from) * e); if (k < 1 && pn.isConnected) requestAnimationFrame(step); };
    pn.textContent = from; requestAnimationFrame(step);
  }
  const LV_TITLES = ["Arrancando", "Constante", "Enfocado", "Disciplinado", "Imparable", "Maestro del día", "Leyenda"];
  function xpInfo() {
    let xp = 0;
    for (const x of tasks) if (x.done) xp += x.prio ? 15 : 10;
    for (const h of habits) xp += Object.keys(h.log || {}).length * 8;
    for (const m of Object.values(focusLog)) xp += Math.round(+m || 0);
    xp += Object.keys(moodLog).length * 2;
    let lvl = 1, need = 100, base = 0;
    while (xp >= base + need && lvl < 99) { base += need; lvl++; need = Math.round((need * 1.3) / 10) * 10; }
    return { xp, lvl, into: xp - base, need, pct: Math.round(((xp - base) / need) * 100), title: LV_TITLES[Math.min(lvl - 1, LV_TITLES.length - 1)] };
  }
  function badges() {
    const done = tasks.filter((x) => x.done), fTot = Object.values(focusLog).reduce((a, b) => a + (+b || 0), 0);
    const bestS = Math.max(0, ...habits.map(streak)), hrs = done.filter((x) => x.doneAt).map((x) => new Date(x.doneAt).getHours());
    return [
      ["🌱", "Primer paso", "Completa tu primera tarea", done.length >= 1],
      ["🔥", "En racha", "3 días seguidos en un hábito", bestS >= 3],
      ["🏆", "Semana perfecta", "7 días seguidos en un hábito", bestS >= 7],
      ["🎯", "Enfocado", "100 minutos de foco", fTot >= 100],
      ["🧠", "Mente zen", "500 minutos de foco", fTot >= 500],
      ["⚡", "Máquina", "50 tareas hechas", done.length >= 50],
      ["🌅", "Madrugador", "Termina una tarea antes de las 8am", hrs.some((h) => h < 8)],
      ["🌙", "Noctámbulo", "Termina una tarea después de las 10pm", hrs.some((h) => h >= 22)],
      ["🗂️", "Organizado", "Ten 5 listas o más", lists.length >= 5],
      ["😊", "Autoconsciente", "Registra tu ánimo 7 días", Object.keys(moodLog).length >= 7],
    ];
  }
  function checkLevel() {
    if (!store) return;
    const L = xpInfo(), prev = +ls.get("foco-lvl", "0");
    const got = badges().filter((b) => b[3]).map((b) => b[1]);
    let seen = []; try { seen = JSON.parse(ls.get("foco-badges", "[]")) || []; } catch (e) {}
    const fresh = got.filter((n) => !seen.includes(n));
    if (fresh.length || got.length !== seen.length) ls.set("foco-badges", JSON.stringify(got));
    if (L.lvl !== prev) ls.set("foco-lvl", String(L.lvl));
    if (!ready || !prev) return;
    if (L.lvl > prev) setTimeout(() => party("lvl", L), 650);
    else if (fresh.length) { const b = badges().find((x) => x[1] === fresh[0]); setTimeout(() => toast(`Logro: ${b[1]}`), 900); }
  }
  function dayCheck(before) { const S = todayStats(); if (before < 100 && S.pct === 100 && S.total > 1) setTimeout(() => party("day"), 350); }
  function party(kind, L) {
    if (document.querySelector(".party")) { setTimeout(() => party(kind, L), 1800); return; }
    const S = todayStats(), p = document.createElement("div"); p.className = "party"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", kind === "lvl" ? "Subiste de nivel" : "Día completo");
    p.innerHTML = kind === "lvl"
      ? `<div class="pc"><div class="big">${L.lvl}</div><h2>¡Subiste a nivel ${L.lvl}!</h2><p>Ahora eres <b style="color:var(--ink)">${esc(L.title)}</b></p><small>Toca para seguir</small></div>`
      : `<div class="pc"><div class="big">${svgI("check", 3.2)}</div><h2>¡Día completo!</h2><p>${S.tDone} tarea${S.tDone === 1 ? "" : "s"} · ${S.hDone} hábito${S.hDone === 1 ? "" : "s"}${S.focus ? ` · ${S.focus} min de foco` : ""}</p><small>Toca para seguir</small></div>`;
    document.body.append(p); blip(kind === "lvl" ? "lvl" : "party"); buzz([30, 60, 30, 60, 90]);
    let n = 0; const iv = setInterval(() => { confetti(innerWidth * (.15 + Math.random() * .7), innerHeight * (.2 + Math.random() * .4), 26); if (++n >= 6) clearInterval(iv); }, 240);
    const close = () => { clearInterval(iv); p.remove(); }; p.onclick = close; setTimeout(close, 4600);
  }
  const MOODS = [["😫", "Agotado"], ["😕", "Bajón"], ["😐", "Normal"], ["🙂", "Bien"], ["🤩", "Increíble"]];
  function moodRow() {
    const v = moodLog[today()];
    return `<div class="mood"><span>${v ? `Hoy te sientes <b style="color:var(--ink)">${MOODS[v - 1][1].toLowerCase()}</b>` : "¿Cómo te sientes hoy?"}</span><div class="mo">${MOODS.map(([e, n], i) => `<button type="button" data-mood="${i + 1}" aria-pressed="${v === i + 1}" aria-label="${n}" title="${n}">${e}</button>`).join("")}</div></div>`;
  }
  function pickSheet() {
    const t = today(), pool = tasks.filter((x) => isTodo(x) && !x.done && (!x.due || x.due <= t));
    if (!pool.length) return toast("No tienes tareas pendientes para hoy 🎉");
    openSheet("Elige por mí", `<p class="muted" style="margin:0 0 12px;font-size:14px">¿No sabes por dónde empezar? Deja que MANDO decida (las importantes y atrasadas tienen más suerte).</p>
      <div class="slot" id="slot"><b id="slotT">🎲</b></div>
      <div class="actions" style="margin-top:14px"><button class="btn" type="button" id="slotAgain">Girar otra vez</button><button class="btn primary" type="button" id="slotGo" disabled>Empezar con foco</button></div>`, () => {
      let pick = null, spinning = false;
      const pref = pool.filter((x) => x.prio || (x.due && x.due < t));
      const spin = () => {
        if (spinning) return; spinning = true; $("slotGo").disabled = true; $("slot").classList.remove("win");
        let i = 0, delay = 55; const total = pool.length === 1 ? 6 : 14 + Math.floor(Math.random() * 5);
        const step = () => {
          const el = $("slotT"); if (!el) return;
          let next = i === total - 1 && pref.length && Math.random() < .55 ? pref[Math.floor(Math.random() * pref.length)] : pool[Math.floor(Math.random() * pool.length)];
          if (pool.length > 1 && pick && next.id === pick.id) next = pool[(pool.indexOf(next) + 1) % pool.length];
          pick = next; el.textContent = pick.title; el.classList.remove("roll"); void el.offsetWidth; el.classList.add("roll");
          blip("tick"); buzz(4); i++;
          if (i < total) { delay *= 1.13; setTimeout(step, delay); }
          else { spinning = false; $("slot").classList.add("win"); $("slotGo").disabled = false; blip("done"); buzz([20, 40, 30]); const r = $("slot").getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + r.height / 2, 22); }
        };
        step();
      };
      $("slotAgain").onclick = spin;
      $("slotGo").onclick = () => { if (!pick) return; timer.task = pick.id; focusSheet(); };
      spin();
    });
  }
  let ctxEl = null, ctxSwallow = false;
  function closeCtx() { if (ctxEl) { ctxEl.remove(); ctxEl = null; } document.querySelectorAll(".task.held").forEach((e) => e.classList.remove("held")); }
  function openCtx(id, x, y) {
    closeCtx(); const t = tasks.find((z) => z.id === id); if (!t) return; buzz(25); blip("soft");
    const items = [["done", t.done ? "↺  Marcar pendiente" : "✓  Completar"], ...(t.done ? [] : [["tom", "↷  Pasar a mañana"]]), ["prio", t.prio ? "☆  Quitar importante" : "★  Marcar importante"], ...(t.done ? [] : [["foc", "⏱  Enfocarme en esta"]]), ["dup", "⧉  Duplicar a mañana"], ["edit", "✎  Editar"], ["del", "🗑  Borrar"]];
    const m = document.createElement("div"); m.className = "ctx"; m.setAttribute("role", "menu");
    m.innerHTML = items.map(([k, l]) => `<button type="button" role="menuitem" data-ctx="${k}"${k === "del" ? ' class="del"' : ""}>${l}</button>`).join("");
    document.body.append(m); const w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + "px"; m.style.top = (y + h + 14 > innerHeight ? Math.max(8, y - h - 14) : y + 14) + "px";
    ctxEl = m; m._top = $("main").scrollTop;
    const row = document.querySelector(`.task[data-task="${CSS.escape(id)}"]`); if (row) row.classList.add("held");
    m.addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b) return; const k = b.dataset.ctx; closeCtx();
      const cur = tasks.find((z) => z.id === id); if (!cur) return;
      const el = document.querySelector(`.task[data-task="${CSS.escape(id)}"] .check`);
      if (k === "done") return toggleTask(id, el);
      if (k === "tom") return postpone(id);
      if (k === "prio") { buzz(6); return store.setTask({ ...cur, prio: !cur.prio, urg: false }); }
      if (k === "foc") { timer.task = id; return focusSheet(); }
      if (k === "edit") return editTask(id);
      if (k === "dup") { const base = cur.due && cur.due >= today() ? cur.due : today(); const nd = ymd(addDays(parseYmd(base), 1)); const copy = { ...cur, id: uid("t"), due: nd, done: false, doneAt: null, next: null, rep: "", created: Date.now(), sub: (cur.sub || []).map((s2) => ({ t: s2.t, d: false })) }; await store.setTask(copy); buzz(10); return toast(`Duplicada para ${nice(nd).toLowerCase()}${clashTxt(copy)}`); }
      if (k === "del") { await store.delTask(id); toast("Tarea borrada", () => store.setTask(cur)); }
    });
    setTimeout(() => { const f = m.querySelector("button"); if (f) f.focus({ preventScroll: true }); }, 0);
  }
  function themeSheet() {
    openSheet("Apariencia", `<div class="themes">${THEMES.map(([k, n, dsc, bg, sf, ac, ink]) => `<button class="th" type="button" data-themek="${k}" aria-pressed="${k === theme}" style="--tb:${sf};--ts:${bg};--ta:${ac};--ti:${ink}"><span class="sw"><i></i></span><span><b>${n}</b><br><small>${dsc}</small></span></button>`).join("")}</div>
      <div class="tgl-row"><span>Vista</span><div class="seg dens">${[["comoda", "Cómoda"], ["compacta", "Compacta"]].map(([k, n]) => `<button type="button" class="${density === k ? "on" : ""}" data-dens="${k}">${n}</button>`).join("")}</div></div>
      <div class="tgl-row"><span>Sonidos al completar</span><button class="tgl" type="button" role="switch" id="sndT" aria-checked="${sounds}" aria-label="Sonidos al completar"></button></div>
      <div class="tgl-row"><span>Tu nombre</span><input class="in" id="nmIn" aria-label="Tu nombre" maxlength="24" placeholder="${esc(userName || "Cómo te llamo")}" value="${esc(ls.get("foco-name", ""))}" style="max-width:170px;padding:8px 10px"></div>
      <p class="muted" style="font-size:12.5px;margin:10px 2px 0">El tema y tu nombre se guardan en este dispositivo.</p>`, () => {
      $("nmIn").addEventListener("input", () => { ls.set("foco-name", $("nmIn").value.trim()); render(true); });
      $("sheetBody").querySelector(".themes").onclick = (e) => { const b = e.target.closest("[data-themek]"); if (b) setTheme(b.dataset.themek, e.clientX, e.clientY); };
      $("sheetBody").querySelector(".dens").onclick = (e) => { const b = e.target.closest("[data-dens]"); if (!b) return; density = b.dataset.dens; ls.set("foco-density", density); document.documentElement.dataset.density = density; $("sheetBody").querySelectorAll("[data-dens]").forEach((x) => x.classList.toggle("on", x === b)); };
      $("sndT").onclick = () => { sounds = !sounds; ls.set("foco-sounds", sounds ? "1" : "0"); $("sndT").setAttribute("aria-checked", String(sounds)); if (sounds) blip("done"); };
    });
  }
  function setTheme(k, x, y) {
    if (k === theme) return; theme = k; ls.set("foco-theme", k); buzz(12);
    const root = document.documentElement; root.style.setProperty("--vx", (x || innerWidth / 2) + "px"); root.style.setProperty("--vy", (y || 0) + "px");
    const apply = () => { applyTheme(k); themeSheet(); };
    if (document.startViewTransition && !reduced()) document.startViewTransition(apply); else apply();
  }
  function progressSheet() {
    const L = xpInfo(), B = badges(), got = B.filter((b) => b[3]).length;
    openSheet("Tu progreso", `<div class="lv-hero"><div class="lv-num">${L.lvl}</div><div style="display:grid;gap:6px;min-width:0"><b style="font-size:17px">${esc(L.title)}</b><div class="lvl"><span class="lv-bar"><i style="width:${L.pct}%"></i></span><span class="lv-t">${L.into}/${L.need} XP</span></div><small class="muted" style="font-weight:700;font-size:12.5px">Te faltan ${L.need - L.into} XP para el nivel ${L.lvl + 1} · total ${L.xp} XP</small></div></div>
      <h4 class="sheet-sub">Cómo ganas XP</h4><div class="wk-kpis"><div><b>+10</b><small>por tarea (+15 si es ★)</small></div><div><b>+8</b><small>por hábito cumplido</small></div><div><b>+1</b><small>por minuto de foco</small></div></div>
      <h4 class="sheet-sub">Logros · ${got} de ${B.length}</h4><div class="badges">${B.map(([e, n, dsc, ok]) => `<div class="bdg${ok ? "" : " lock"}"><span class="e">${e}</span><b>${esc(n)}</b><small>${esc(dsc)}</small></div>`).join("")}</div>`);
  }

  // ---------- sheets ----------
  let sheetT = null;
  function openSheet(title, html, after) {
    clearTimeout(sheetT); $("sheetTitle").textContent = title; $("sheetBody").innerHTML = html;
    $("sheet").hidden = false; $("scrim").hidden = false;
    requestAnimationFrame(() => { $("sheet").classList.add("open"); $("scrim").classList.add("open"); });
    if (after) after();
  }
  function closeSheet() {
    if ($("sheet").hidden) return; stopTimerView();
    $("sheet").classList.remove("open"); $("scrim").classList.remove("open");
    sheetT = setTimeout(() => { $("sheet").hidden = true; $("scrim").hidden = true; $("sheetBody").innerHTML = ""; }, 240);
  }
  $("sheetX").onclick = () => $("scrim").click();
  const segBtns = (name, opts, cur) => `<div class="seg" data-seg="${name}">${opts.map(([v, l]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${String(v) === String(cur)}">${l}</button>`).join("")}</div>`;
  function bindSeg(root, name, multi, onChange) {
    root.querySelectorAll(`[data-seg="${name}"] button`).forEach((b) => b.addEventListener("click", () => {
      if (multi) b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
      else root.querySelectorAll(`[data-seg="${name}"] button`).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      onChange && onChange(b.dataset.v); }));
  }
  const segVal = (root, name) => { const b = root.querySelector(`[data-seg="${name}"] button[aria-pressed="true"]`); return b ? b.dataset.v : null; };
  const segVals = (root, name) => [...root.querySelectorAll(`[data-seg="${name}"] button[aria-pressed="true"]`)].map((b) => b.dataset.v);

  async function verFoto(k) {
    const u = await window.parent.NIDO.partes("caja").fotoVer(k, "full").catch(() => null); if (!u) return toast("Esa foto aún no llega a este equipo");
    const d = document.createElement("div"); d.className = "verf"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Foto"); d.innerHTML = `<button type="button" aria-label="Cerrar foto">✕</button><img alt="Foto de la tarea"><button type="button" class="verf-c" disabled>Compartir foto</button>`; d.querySelector("img").src = u; d.onclick = (e) => { e.stopPropagation(); d.remove(); }; document.body.append(d); d.querySelector("button").focus();
    const c = d.querySelector(".verf-c"); let F; try { const b = await (await fetch(u)).blob(); F = new File([b], `foto.${/png/.test(b.type) ? "png" : /webp/.test(b.type) ? "webp" : "jpg"}`, { type: b.type || "image/jpeg" }); } catch (e) { return c.remove(); }
    const baja = () => { const a = document.createElement("a"), q = URL.createObjectURL(F); a.href = q; a.download = F.name; a.click(); setTimeout(() => URL.revokeObjectURL(q), 30000); toast("Foto descargada"); }, puede = !!navigator.canShare?.({ files: [F] });
    c.disabled = false; if (!puede) c.textContent = "Descargar foto"; c.onclick = (e) => { e.stopPropagation(); if (!puede) return baja(); navigator.share({ files: [F] }).catch((x) => { if (x?.name !== "AbortError") baja(); }); };
  }
  function editTask(id) {
    const x = tasks.find((t) => t.id === id); if (!x) return;
    let sub = JSON.parse(JSON.stringify(x.sub || [])), foto = x.foto || ""; const PF = () => window.parent.NIDO.partes("caja");
    const subsHtml = () => sub.map((s, i) => `<div class="sub${s.d ? " done" : ""}"><button class="check" type="button" data-subt="${i}" aria-label="Completar paso">${svgI("check", 3)}</button><span>${esc(s.t)}</span><button class="x" type="button" data-subx="${i}" aria-label="Quitar paso">×</button></div>`).join("");
    openSheet("Editar tarea", `
      <div class="field"><label for="etTitle">Tarea</label><input class="in" id="etTitle" value="${esc(x.title)}"></div>
      <div class="field"><span class="lbl">Cuándo</span>${segBtns("when", [["", "Sin fecha"], [today(), "Hoy"], [ymd(addDays(new Date(), 1)), "Mañana"], ["pick", "Elegir…"]], [today(), ymd(addDays(new Date(), 1)), ""].includes(x.due || "") ? (x.due || "") : "pick")}
        <div class="row2" style="margin-top:6px"><input class="in" type="date" id="etDate" value="${esc(x.due || "")}" aria-label="Fecha"><input class="in" type="time" id="etTime" value="${esc(x.time || "")}" aria-label="Desde"></div>
        <div class="row2 end-row" style="margin-top:6px"><label class="mini-l" for="etEnd">Hasta</label><input class="in" type="time" id="etEnd" value="${esc(x.end || "")}" aria-label="Hasta"><small class="muted et-nx" id="etNx"></small></div>
        <div class="seg durs" style="margin-top:6px">${[[30, "30 min"], [60, "1 h"], [90, "1 h 30"], [120, "2 h"], [180, "3 h"]].map(([m, l]) => `<button type="button" data-dur="${m}">${l}</button>`).join("")}</div></div>
      <div class="field"><span class="lbl">Pasos</span><div class="subs" id="etSubs">${subsHtml()}</div><div class="masp"><input class="in" id="etSubIn" aria-label="Agregar un paso" placeholder="Agregar un paso" maxlength="120" enterkeyhint="done"><button type="button" id="etSubOk" aria-label="Agregar paso">${svgI("plus", 2.4)}</button></div></div>
      <div class="field"><span class="lbl">Foto</span><div class="etf" id="etFoto"></div></div>
      <details class="more-opts"${x.list || x.prio || x.rep || x.monto || x.place || x.notes || (x.remind ?? 10) !== 10 ? " open" : ""}><summary>Más opciones <small>lista · prioridad · repetir · pago · notas</small></summary>
      <div class="field"${isTodo(x) ? "" : ' style="display:none"'}><span class="lbl">Lista</span>${segBtns("list", [["", "Ninguna"], ...lists.map((L) => [L.id, `${L.emoji} ${esc(L.name)}`])], x.list || "")}</div>
      <div class="field"><span class="lbl">Prioridad</span>${segBtns("prio", [["0", "Normal"], ["1", "★ Importante"], ["2", "🔥 Urgente"]], x.urg ? "2" : x.prio ? "1" : "0")}</div>
      <div class="field"><span class="lbl">Repetir</span>${segBtns("rep", [["", "No"], ["diaria", "Cada día"], ["laborables", "Lun a vie"], ["semanal", "Cada semana"], ["mensual", "Cada mes"]], x.rep || "")}</div>
      <div class="field"><span class="lbl">Monto (si es un pago)</span><div class="row2"><input class="in" id="etMonto" aria-label="Monto" type="number" inputmode="decimal" step="0.01" min="0" value="${x.monto || ""}" placeholder="Ej: 120"><select class="in" id="etMon"><option value="PEN"${x.moneda !== "USD" ? " selected" : ""}>S/ soles</option><option value="USD"${x.moneda === "USD" ? " selected" : ""}>US$ dólares</option></select></div></div>
      <div class="field"><label for="etPlace">Lugar</label><input class="in" id="etPlace" value="${esc(x.place || "")}" placeholder="Opcional"></div>
      <div class="field"><span class="lbl">Avisarme</span>${segBtns("rem", REMIND, String(x.remind ?? 10))}</div>
      <div class="field"><label for="etNotes">Notas</label><textarea class="in" id="etNotes">${esc(x.notes || "")}</textarea></div>
      </details>
      <div class="actions"><button class="btn danger" type="button" id="etDel">Eliminar</button><button class="btn primary" type="button" id="etSave">Guardar</button></div>`, () => {
      const root = $("sheetBody");
      bindSeg(root, "when", false, (v) => { if (v === "pick") $("etDate").showPicker?.(); else $("etDate").value = v; tSync(); });
      const tRow = $("etDate").closest(".row2"), tSync = () => { const hasD = !!$("etDate").value || segVal(root, "when") === "pick", hasT = !!$("etTime").value; tRow.hidden = !hasD; root.querySelector(".end-row").hidden = !hasT; root.querySelector(".durs").hidden = !hasT; };
      ["etDate", "etTime"].forEach((k) => $(k).addEventListener("input", tSync)); tSync();
      $("etDate").addEventListener("change", () => root.querySelectorAll('[data-seg="when"] button').forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === "pick"))));
      bindSeg(root, "list"); bindSeg(root, "prio"); bindSeg(root, "rep"); bindSeg(root, "rem");
      root.querySelector(".durs").addEventListener("click", (e) => { const b = e.target.closest("[data-dur]"); if (!b) return; if (!$("etTime").value) $("etTime").value = fromMin(Math.ceil((new Date().getHours() * 60 + new Date().getMinutes()) / 30) * 30); $("etEnd").value = fromMin((toMin($("etTime").value) + +b.dataset.dur) % 1440); buzz(6); etNx(); });
      const etNx = () => { const a = $("etTime").value, z = $("etEnd").value; $("etNx").textContent = a && z && z < a ? `🌙 termina al día siguiente (${z})` : a && z && z !== a ? durTxt(toMin(z) - toMin(a)) : ""; };
      ["etTime", "etEnd"].forEach((k) => $(k).addEventListener("input", etNx)); etNx();
      const reFoto = async () => {
        const z = $("etFoto"); if (!z) return;
        if (!foto) { z.innerHTML = `<label class="btn etf-a">${svgI("plus", 2.2)}<span>Agregar foto</span><input type="file" accept="image/*" id="etFotoIn"></label><small class="muted" id="etFotoM"></small>`; $("etFotoIn").onchange = async (e) => { const f = e.target.files[0]; if (!f) return; $("etFotoM").textContent = "Cargando…"; try { const k = await PF().fotoNueva(f); if (!$("etFoto")) return PF().fotoSuelta(k); foto = k; nuevas.push(k); reFoto(); } catch (er) { if ($("etFotoM")) $("etFotoM").textContent = "No pude abrir esa imagen."; } }; return; }
        z.innerHTML = `<button type="button" class="etf-v" aria-label="Ver foto"></button><button type="button" class="btn" id="etFotoX">Quitar</button>`; $("etFotoX").onclick = () => { foto = ""; reFoto(); };
        const k = foto, u = await PF().fotoVer(k, "thumb").catch(() => null), v = z.querySelector(".etf-v"); if (!v || foto !== k) return; if (!u) { v.textContent = "Aún no llega a este equipo"; return; } v.style.backgroundImage = `url("${u}")`; v.onclick = () => verFoto(k);
      }, nuevas = []; reFoto();
      const reSub = () => { $("etSubs").innerHTML = subsHtml(); };
      $("etSubs").addEventListener("click", (e) => { const t = e.target.closest("button"); if (!t) return; if (t.dataset.subt) { sub[+t.dataset.subt].d = !sub[+t.dataset.subt].d; buzz(6); } if (t.dataset.subx) sub.splice(+t.dataset.subx, 1); reSub(); });
      $("etSubIn").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); masSub(); } });
      const masSub = () => { const v = $("etSubIn").value.trim(); if (!v) return; sub.push({ t: v, d: false }); $("etSubIn").value = ""; reSub(); };
      $("etSubOk").onclick = () => { masSub(); $("etSubIn").focus(); };
      $("etSave").onclick = async () => {
        masSub(); const title = $("etTitle").value.trim(); if (!title) { $("etTitle").focus(); return; }
        const time = $("etTime").value || null; let due = $("etDate").value || null; if (time && !due) due = today();
        if (time && $("etEnd").value && $("etEnd").value === time) { $("etEnd").focus(); toast("La hora de fin no puede ser igual a la de inicio"); return; }
        let end = time && $("etEnd").value ? $("etEnd").value : null;
        const rep = segVal(root, "rep") || ""; if (rep && !due) due = today();
        const isMoney = parseFloat($("etMonto").value) > 0;
        await store.setTask({ ...x, kind: isMoney ? "pago" : x.kind === "pago" ? "" : x.kind, title, due, time, end, list: isMoney || !isTodo(x) ? null : segVal(root, "list") || null, prio: segVal(root, "prio") !== "0", urg: segVal(root, "prio") === "2", rep, rday: rep === "mensual" ? (x.rep === "mensual" && x.rday ? x.rday : due ? parseYmd(due).getDate() : null) : null, monto: parseFloat($("etMonto").value) > 0 ? Math.round(parseFloat($("etMonto").value) * 100) / 100 : null, moneda: $("etMon").value, place: $("etPlace").value.trim(), remind: +(segVal(root, "rem") ?? 10), notes: $("etNotes").value.trim(), sub, foto });
        for (const k of [x.foto, ...nuevas]) if (k && k !== foto) PF().fotoSuelta(k);
        closeSheet(); toast("Guardado ✓");
      };
      $("etDel").onclick = async () => { const copy = { ...x }; await store.delTask(x.id); closeSheet(); toast("Tarea eliminada", () => store.setTask(copy)); if (x.foto) setTimeout(() => PF() && PF().fotoSuelta(x.foto), 60000); };
    });
  }
  function listSheet(id) {
    const L = id ? listOf(id) : { name: "", emoji: EMOJIS[lists.length % 6] || "📝", color: COLORS[lists.length % COLORS.length] };
    let emoji = L.emoji, color = L.color;
    openSheet(id ? "Editar lista" : "Nueva lista", `
      <div class="field"><label for="lsName">Nombre</label><input class="in" id="lsName" value="${esc(L.name)}" placeholder="Ej: Universidad"></div>
      <div class="field"><span class="lbl">Ícono</span><div class="emojis" id="lsEmo">${EMOJIS.map((e) => `<button type="button" data-e="${e}" aria-pressed="${e === emoji}">${e}</button>`).join("")}</div></div>
      <div class="field"><span class="lbl">Color</span><div class="colors" id="lsCol">${COLORS.map((c) => `<button type="button" data-c="${c}" style="--c:${c}" aria-pressed="${c === color}" aria-label="Color"></button>`).join("")}</div></div>
      <p class="muted" id="lsMsg" style="font-size:13px;margin:10px 0 0"></p>
      <div class="actions">${id ? `<button class="btn danger" type="button" id="lsDel">Borrar lista</button>` : `<button class="btn" type="button" id="lsCancel">Cancelar</button>`}<button class="btn primary" type="button" id="lsSave">${id ? "Guardar" : "Crear lista"}</button></div>`, () => {
      $("lsEmo").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; emoji = b.dataset.e; $("lsEmo").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); };
      $("lsCol").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; color = b.dataset.c; $("lsCol").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); };
      if (!id) setTimeout(() => $("lsName").focus(), 300);
      $("lsSave").onclick = async () => {
        const name = $("lsName").value.trim(); if (!name) { $("lsName").focus(); return; }
        if (id) await saveLists(lists.map((x) => (x.id === id ? { ...x, name, emoji, color } : x)));
        else { const n = { id: uid("l"), name, emoji, color }; await saveLists([...lists, n]); openList = n.id; view = "listas"; }
        closeSheet(); render(); toast(id ? "Lista actualizada ✓" : `Lista “${name}” creada ✓`);
      };
      if ($("lsCancel")) $("lsCancel").onclick = closeSheet;
      if ($("lsDel")) {
        let armed = false;
        $("lsDel").onclick = async () => {
          const n = tasks.filter((t) => t.list === id).length;
          if (!armed) { armed = true; $("lsDel").textContent = "Toca otra vez para borrar"; $("lsMsg").textContent = n ? `Se borrarán también sus ${n} tareas.` : ""; return; }
          for (const t of tasks.filter((t) => t.list === id)) await store.delTask(t.id);
          await saveLists(lists.filter((x) => x.id !== id)); openList = null; closeSheet(); render(); toast("Lista borrada");
        };
      }
    });
  }
  function habitSheet(id) {
    const h = id ? habits.find((x) => x.id === id) : { name: "", emoji: "💧", color: COLORS[(habits.length + 1) % COLORS.length], days: [0, 1, 2, 3, 4, 5, 6] };
    let emoji = h.emoji, color = h.color;
    const days = h.days && h.days.length ? h.days : [0, 1, 2, 3, 4, 5, 6];
    let heat = "";
    if (id) {
      const end = new Date(), monday = addDays(parseYmd(today()), -((end.getDay() + 6) % 7)), start = addDays(monday, -7 * 11);
      const cols = []; for (let w = 0; w < 12; w++) { const c = []; for (let d = 0; d < 7; d++) { const dt = addDays(start, w * 7 + d), s = ymd(dt); c.push(`<i class="${dt > end ? "fut" : doneOn(h, s) ? "on" : !isScheduled(h, s) ? "off" : ""}" title="${s}"></i>`); } cols.push(`<div class="col">${c.join("")}</div>`); }
      heat = `<div class="field" style="--hc:${h.color}"><span class="lbl">Últimas 12 semanas · racha actual ${streak(h)} 🔥</span><div class="heat">${cols.join("")}</div></div>`;
    }
    openSheet(id ? h.name : "Nuevo hábito", `${heat}
      <div class="field"><label for="hbName">Hábito</label><input class="in" id="hbName" value="${esc(h.name)}" placeholder="Ej: Leer 20 minutos"></div>
      <div class="field"><span class="lbl">Ícono</span><div class="emojis" id="hbEmo">${EMOJIS.map((e) => `<button type="button" data-e="${e}" aria-pressed="${e === emoji}">${e}</button>`).join("")}</div></div>
      <div class="field"><span class="lbl">Color</span><div class="colors" id="hbCol">${COLORS.map((c) => `<button type="button" data-c="${c}" style="--c:${c}" aria-pressed="${c === color}" aria-label="Color"></button>`).join("")}</div></div>
      <div class="field"><span class="lbl">¿Qué días?</span><div class="seg days" data-seg="days">${WEEK_ORDER.map((d) => `<button type="button" data-v="${d}" aria-pressed="${days.includes(d)}">${DAY1[d]}</button>`).join("")}</div></div>
      <div class="actions">${id ? `<button class="btn danger" type="button" id="hbDel">Borrar</button>` : `<button class="btn" type="button" id="hbCancel">Cancelar</button>`}<button class="btn primary" type="button" id="hbSave">${id ? "Guardar" : "Crear hábito"}</button></div>`, () => {
      const root = $("sheetBody");
      $("hbEmo").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; emoji = b.dataset.e; $("hbEmo").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); };
      $("hbCol").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; color = b.dataset.c; $("hbCol").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); };
      bindSeg(root, "days", true);
      $("hbSave").onclick = async () => {
        const name = $("hbName").value.trim(); if (!name) { $("hbName").focus(); return; }
        const d = segVals(root, "days").map(Number); if (!d.length) { toast("Elige al menos un día."); return; }
        await store.setHabit({ ...(id ? h : { id: uid("h"), log: {}, created: today() }), name, emoji, color, days: d });
        closeSheet(); toast(id ? "Hábito actualizado ✓" : `Hábito “${name}” creado 🌱`);
      };
      if ($("hbCancel")) $("hbCancel").onclick = closeSheet;
      if ($("hbDel")) { let armed = false; $("hbDel").onclick = async () => { if (!armed) { armed = true; $("hbDel").textContent = "Toca otra vez: se pierde la racha"; return; } await store.delHabit(id); closeSheet(); toast("Hábito borrado"); }; }
    });
  }

  // ---------- "Tu semana" ----------
  function weekSheet(range) {
    range = range || ls.get("foco-stats", "semana"); if (range !== "mes") range = "semana"; ls.set("foco-stats", range);
    const N = range === "mes" ? 30 : 7, from = ymd(addDays(new Date(), -(N - 1)));
    const days = Array.from({ length: N }, (_, i) => addDays(new Date(), i - (N - 1)));
    const rows = days.map((d) => {
      const s = ymd(d);
      const done = tasks.filter((x) => x.done && diaH(x.doneAt) === s).length;
      const hs = habits.filter((h) => isScheduled(h, s) && (!h.created || h.created <= s));
      const hd = hs.filter((h) => doneOn(h, s)).length;
      return { d, s, done, focus: focusLog[s] || 0, hp: hs.length ? Math.round((hd / hs.length) * 100) : null };
    });
    const maxT = Math.max(1, ...rows.map((r) => r.done)), maxF = Math.max(25, ...rows.map((r) => r.focus));
    const totT = rows.reduce((a, r) => a + r.done, 0), totF = rows.reduce((a, r) => a + r.focus, 0);
    const hps = rows.filter((r) => r.hp != null), hAvg = hps.length ? Math.round(hps.reduce((a, r) => a + r.hp, 0) / hps.length) : null;
    const best = habits.map((h) => [h, streak(h)]).sort((a, b) => b[1] - a[1])[0];
    const lab = (r, i) => (N === 7 ? DAY1[r.d.getDay()] : i % 5 === 4 || i === 0 ? r.d.getDate() : "");
    const bars = (key, max, cls, fmtV) => `<div class="wk-bars${N > 7 ? " dense" : ""}">${rows.map((r, i) => `<div class="wk-col${r.s === today() ? " today" : ""}"><span class="wk-v">${r[key] && N === 7 ? fmtV(r[key]) : ""}</span><i class="${cls}" style="height:${Math.max(4, (r[key] / max) * 100)}%" title="${r.s}: ${r[key]}"></i><small>${lab(r, i)}</small></div>`).join("")}</div>`;
    // completion: tasks that were due in the period (up to today) and how many got done
    const dueIn = tasks.filter((x) => x.due && x.due >= from && x.due <= today()), doneIn = dueIn.filter((x) => x.done).length;
    const cPct = dueIn.length ? Math.round((doneIn / dueIn.length) * 100) : null;
    const pendNow = tasks.filter((x) => !x.done).length, lateNow = tasks.filter((x) => !x.done && x.due && x.due < today()).length;
    const byList = {}; for (const x of tasks) if (x.done && diaH(x.doneAt) >= from) { const L = listOf(x.list), k = L ? `${L.emoji} ${L.name}` : x.monto ? "💰 Pagos" : "Sin lista"; byList[k] = byList[k] || { n: 0, c: L ? L.color : x.monto ? "var(--amber)" : "var(--line-2)" }; byList[k].n++; }
    const listRows = Object.entries(byList).sort((a, b) => b[1].n - a[1].n).slice(0, 6), lmx = listRows.length ? listRows[0][1].n : 1;
    // the last 5 weeks of activity (tasks done + habits done), Monday first
    const heat = (() => { const end = parseYmd(today()), start = addDays(end, -((end.getDay() + 6) % 7) - 28), cells = [];
      for (let d = start; d <= end; d = addDays(d, 1)) { const k = ymd(d), v = tasks.filter((x) => x.done && diaH(x.doneAt) === k).length + habits.filter((h) => doneOn(h, k)).length; cells.push([k, v]); }
      const mx = Math.max(1, ...cells.map((c) => c[1])); return `<div class="heat">${["L", "M", "X", "J", "V", "S", "D"].map((x) => `<small>${x}</small>`).join("")}${cells.map(([k, v]) => `<i class="lv${v ? Math.min(4, Math.ceil((v / mx) * 4)) : 0}${k === today() ? " today" : ""}" title="${k}: ${v}"></i>`).join("")}</div>`; })();
    const habRows = habits.map((h) => { const sch = rows.filter((r) => isScheduled(h, r.s) && (!h.created || h.created <= r.s)), dn = sch.filter((r) => doneOn(h, r.s)).length; return [h, sch.length ? Math.round((dn / sch.length) * 100) : null, streak(h)]; }).filter((x) => x[1] != null);
    openSheet("Estadísticas", `${segBtns("range", [["semana", "Últimos 7 días"], ["mes", "Últimos 30 días"]], range)}
      <div class="wk-kpis four"><div><b>${cPct == null ? "—" : cPct + "%"}</b><small>cumplimiento${dueIn.length ? ` (${doneIn}/${dueIn.length})` : ""}</small></div><div><b>${pendNow}</b><small>pendientes${lateNow ? ` · ${lateNow} atrasada${lateNow === 1 ? "" : "s"}` : ""}</small></div></div>
      <div class="wk-kpis"><div><b>${totT}</b><small>tareas hechas</small></div><div><b>${totF >= 60 ? durTxt(totF) : totF}</b><small>${totF >= 60 ? "de foco" : "min de foco"}</small></div><div><b>${hAvg == null ? "—" : hAvg + "%"}</b><small>hábitos cumplidos</small></div></div>
      <h4 class="sheet-sub">Actividad (5 semanas)</h4>${heat}
      ${listRows.length ? `<h4 class="sheet-sub">Completadas por lista</h4><div class="hrs">${listRows.map(([k, v]) => `<div class="hr-row" style="--ec:${v.c}"><span>${esc(k)}</span><i style="width:${Math.max(6, (v.n / lmx) * 100)}%"></i><b>${v.n}</b></div>`).join("")}</div>` : ""}
      ${habRows.length ? `<h4 class="sheet-sub">Cada hábito</h4><div class="hrs">${habRows.map(([h, pc, st]) => `<div class="hr-row" style="--ec:${esc(h.color)}"><span>${esc(h.emoji)} ${esc(h.name)}</span><i style="width:${Math.max(6, pc)}%"></i><b>${pc}%${st ? ` · 🔥${st}` : ""}</b></div>`).join("")}</div>` : ""}
      ${(() => { const wk = weekDays(today()), per = {}; for (const d of wk) for (const e of eventsOn(d)) { const k = e.kind === "b" ? e.title : (listOf((tasks.find((x) => x.id === e.id) || {}).list) || { name: "Eventos" }).name; per[k] = per[k] || { m: 0, c: e.color }; if (!e.open) per[k].m += e.e - e.s; }
        const rowsH = Object.entries(per).filter(([, v]) => v.m).sort((a, b) => b[1].m - a[1].m).slice(0, 6), mx = rowsH.length ? rowsH[0][1].m : 1;
        return rowsH.length ? `<h4 class="sheet-sub">Tu tiempo esta semana (agenda)</h4><div class="hrs">${rowsH.map(([k, v]) => `<div class="hr-row" style="--ec:${v.c}"><span>${esc(k)}</span><i style="width:${Math.max(6, (v.m / mx) * 100)}%"></i><b>${durTxt(v.m)}</b></div>`).join("")}</div>` : ""; })()}
      <h4 class="sheet-sub">Tareas completadas por día</h4>${bars("done", maxT, "t", (v) => v)}
      <h4 class="sheet-sub">Minutos de foco</h4>${bars("focus", maxF, "f", (v) => v)}
      ${habits.length ? `<h4 class="sheet-sub">Hábitos por día</h4><div class="wk-bars">${rows.map((r) => `<div class="wk-col${r.s === today() ? " today" : ""}"><span class="wk-v">${r.hp == null ? "" : r.hp + "%"}</span><i class="h" style="height:${r.hp == null ? 4 : Math.max(4, r.hp)}%"></i><small>${DAY1[r.d.getDay()]}</small></div>`).join("")}</div>` : ""}
      ${Object.keys(moodLog).length ? `<h4 class="sheet-sub">Ánimo</h4><div class="wk-mood">${rows.map((r) => `<div>${moodLog[r.s] ? MOODS[moodLog[r.s] - 1][0] : `<span style="opacity:.25">·</span>`}<small>${DAY1[r.d.getDay()]}</small></div>`).join("")}</div>` : ""}
      ${best && best[1] ? `<div class="wk-best">🔥 Tu mejor racha ahora: <b>${esc(best[0].emoji)} ${esc(best[0].name)} · ${best[1]} día${best[1] === 1 ? "" : "s"}</b></div>` : ""}
      <p class="muted" style="font-size:13px;margin:12px 0 0">${totT >= (N === 7 ? 10 : 40) ? "Muy productivo. ¡Sigue así!" : totT ? "Cada tarea cuenta. Vas avanzando." : "Completa tu primera tarea para ver tus números."}</p>`, () => bindSeg($("sheetBody"), "range", false, (v) => weekSheet(v)));
  }
  function moreSheet() {
    const inst = !standalone() ? `<button class="more-row" type="button" data-more="install"><span class="mi">⬇</span><span><b>Instalar MANDO</b><small>Tenla como app en tu pantalla de inicio</small></span></button>` : "";
    openSheet("Más", `${inst}
      <button class="more-row" type="button" data-bulk="1"><span class="mi">✍️</span><span><b>Escribir mi semana</b><small>Agrega muchos horarios de una vez</small></span></button>
      <button class="more-row" type="button" data-dias="1"><span class="mi">⭐</span><span><b>Días importantes</b><small>Cumpleaños, entregas, feriados con cuenta regresiva</small></span></button>
      <button class="more-row" type="button" data-more="horario"><span class="mi">🗓</span><span><b>Mi horario</b><small>Clases, trabajo y actividades fijas de la semana</small></span></button>
      <button class="more-row" type="button" data-more="search"><span class="mi">${svgI("search")}</span><span><b>Buscar</b><small>Encuentra cualquier tarea, nota o hábito</small></span></button>
      <button class="more-row" type="button" data-more="notif"><span class="mi">${svgI("bell")}</span><span><b>Recordatorios ${notifOn ? "· activados" : ""}</b><small>${notifOn ? (notifPerm() === "granted" ? (pushMine() ? "Llegan aunque MANDO esté cerrada · toca para apagarlos" : "Solo con MANDO abierta · entra con tu cuenta y actívalos otra vez") : notifPerm() === "denied" ? "Notificaciones bloqueadas: solo avisos dentro de MANDO" : "Solo avisos dentro de MANDO") : "Antes y a la hora de tus tareas, con la app cerrada"}</small></span></button>
      <button class="more-row" type="button" data-more="theme"><span class="mi">🎨</span><span><b>Apariencia</b><small>Cambia el tema de colores y los sonidos</small></span></button>
      <button class="more-row" type="button" data-more="progress"><span class="mi">🏅</span><span><b>Tu progreso</b><small>Nivel ${xpInfo().lvl} · logros desbloqueados</small></span></button>
      <button class="more-row" type="button" data-more="week"><span class="mi">${svgI("chart")}</span><span><b>Tu semana</b><small>Tareas, foco y hábitos de los últimos 7 días</small></span></button>
      <button class="more-row" type="button" data-more="backup"><span class="mi">${svgI("save")}</span><span><b>Respaldo</b><small>Descarga o restaura todos tus datos</small></span></button>
      <button class="more-row" type="button" data-more="sync"><span class="mi">${svgI("sync")}</span><span><b>Sincronizar equipos</b><small>${window.claude ? "Para la versión instalada" : getJb() ? "Conectado" : "Usa FOCO en varios dispositivos"}</small></span></button>
      <p class="muted" style="font-size:12.5px;margin:12px 2px 0">Tips: desliza una tarea a la derecha para completarla, a la izquierda para pasarla a mañana, o mantenla presionada para ver más opciones.</p>`);
  }
  function backupSheet() {
    openSheet("Respaldo", `<p class="muted" style="margin-top:0;font-size:14px;color:var(--ink)">Guarda una copia de todo: ${lists.length} listas, ${tasks.length} tareas y ${habits.length} hábitos con sus rachas.</p>
      <button class="btn primary wide" type="button" id="bkDown" style="width:100%">Descargar respaldo</button>
      <h4 class="sheet-sub">Restaurar</h4><p class="muted" style="margin:0 0 8px;font-size:13px">Elige un archivo de respaldo de FOCO (.json). Reemplaza todo lo que tienes ahora.</p>
      <label class="btn archivo">Elegir archivo<input type="file" id="bkFile" accept=".json,application/json"></label><p class="muted" id="bkMsg" style="font-size:13px"></p>
      ${(() => { try { const o = JSON.parse(localStorage.getItem("foco-pre-restore") || "null"); return o && o.docs ? `<button class="btn wide" type="button" id="bkUndo" style="width:100%">Volver a mis datos de antes de restaurar <small>(${esc(new Date(o.fecha).toLocaleDateString("es-PE", { day: "numeric", month: "short" }))})</small></button>` : ""; } catch (e) { return ""; } })()}`, () => {
      if ($("bkUndo")) $("bkUndo").onclick = async () => {
        if ($("bkUndo").dataset.armed !== "1") { $("bkUndo").dataset.armed = "1"; $("bkUndo").textContent = "¿Seguro? Toca otra vez para volver"; return; }
        try { const o = JSON.parse(localStorage.getItem("foco-pre-restore")); await store.replaceAll(o.docs); localStorage.removeItem("foco-pre-restore"); closeSheet(); toast("Volviste a tus datos de antes ✓"); }
        catch (e) { $("bkMsg").textContent = "No se pudo volver: " + ((e && e.message) || "error"); }
      };
      $("bkDown").onclick = async () => {
        const blob = new Blob([JSON.stringify({ app: "FOCO", version: 1, fecha: new Date().toISOString(), docs: allDocs() }, null, 1)], { type: "application/json" });
        const name = `FOCO-respaldo-${today()}.json`;
        let dl = null; try { dl = window.claude && window.claude.use ? await window.claude.use("downloads") : null; } catch (e) {}
        try {
          if (dl) await dl.save({ filename: name, data: blob });
          else if (!window.claude) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
          else throw { code: "unavailable" };
          $("bkMsg").textContent = "Respaldo listo. Guárdalo en un lugar seguro.";
        } catch (e) { if (e && e.code === "declined") return; $("bkMsg").textContent = "No se pudo descargar aquí. Ábrelo en el navegador o en una computadora."; }
      };
      $("bkFile").onchange = async () => {
        const f = $("bkFile").files[0]; if (!f) return;
        try {
          const j = JSON.parse(await f.text());
          if (!j || j.app !== "FOCO" || !j.docs || typeof j.docs !== "object") throw 0;
          const n = Object.keys(j.docs).filter((k) => k.startsWith("t_")).length;
          $("bkMsg").innerHTML = `Respaldo del ${esc(new Date(j.fecha).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" }))} con ${n} tareas. <button class="btn primary" type="button" id="bkGo" style="width:100%;margin-top:8px">Reemplazar mis datos</button>`;
          $("bkGo").onclick = async () => {
            $("bkGo").textContent = "Restaurando…";
            try { localStorage.setItem("foco-pre-restore", JSON.stringify({ fecha: new Date().toISOString(), docs: allDocs() })); } catch (e) { $("bkMsg").textContent = "No pude guardar una copia de seguridad antes de restaurar, así que no reemplacé nada."; return; }
            try { await store.replaceAll(j.docs); closeSheet(); toast("Respaldo restaurado ✓ (tu versión anterior quedó guardada)"); }
            catch (e) { $("bkMsg").textContent = "No se pudo restaurar: " + ((e && e.message) || "error") + ". Tus datos siguen como estaban."; }
          };
        } catch (e) { $("bkMsg").textContent = "Ese archivo no es un respaldo de FOCO."; }
      };
    });
  }
  // every piece of data as the documents the synced stores keep
  function allDocs() {
    const out = { lists: { items: lists }, focus: { log: focusLog }, mood: { log: moodLog }, blocks: { items: blocks }, dias: { items: dias }, plantillas: { items: plants } };
    for (const x of tasks) { const { id, ...rest } = x; out[id.startsWith("t_") ? id : "t_" + id] = rest; }
    for (const h of habits) { const { id, ...rest } = h; out[id.startsWith("h_") ? id : "h_" + id] = rest; }
    return out;
  }
  function parseDocs(entries) {
    const d = { lists: null, tasks: [], habits: [], focus: {}, mood: {}, blocks: [], dias: [], plants: [] };
    for (const [id, v] of entries) {
      if (id === "lists") d.lists = readLists(v);
      else if (id === "focus") d.focus = (v && v.log) || {};
      else if (id === "mood") d.mood = (v && v.log) || {};
      else if (id === "blocks") d.blocks = readBlocks(v);
      else if (id === "dias") d.dias = readDias(v);
      else if (id === "plantillas") d.plants = readPlants(v);
      else if (id.startsWith("t_")) { const t = readTask(id, v); if (t) d.tasks.push(t); }
      else if (id.startsWith("h_")) { const h = readHabit(id, v); if (h) d.habits.push(h); }
    }
    return d;
  }

  // ---------- Supabase: your own account (email + password). Each user only reads and writes their own row ----------
  // The publishable key below is public by design: the database only lets a signed-in user touch their own data.
  const SB_URL = "https://cuwrdlynglhyoidmawcb.supabase.co", SB_KEY = "sb_publishable_oi7snQPD1YRKYwihnx2DHw_9RfXulA2", SB_T = "foco_datos", SB_APP = "FOCO", SB_LS = "foco-supa";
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
  // ---------- JSONBin sync (installed / standalone version) ----------
  const JB = "https://api.jsonbin.io/v3";
  const getJb = () => { try { return JSON.parse(localStorage.getItem("foco-jsonbin") || "null"); } catch (e) { return null; } };
  const setJb = (c) => { try { c ? localStorage.setItem("foco-jsonbin", JSON.stringify(c)) : localStorage.removeItem("foco-jsonbin"); } catch (e) {} };
  const linkCode = (c) => "FOCO-" + btoa(unescape(encodeURIComponent(JSON.stringify({ k: c.key, b: c.bin, h: c.hdr })))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  function readLink(t) {
    try { let s = String(t || "").trim().replace(/^FOCO-/i, "").replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "=";
      const o = JSON.parse(decodeURIComponent(escape(atob(s)))); return o && o.k && o.b ? { key: o.k, bin: o.b, hdr: o.h || "X-Master-Key" } : null; } catch (e) { return null; }
  }
  async function jb(method, path, cfg, body, extra = {}) {
    const headers = { [cfg.hdr || "X-Master-Key"]: cfg.key, ...extra };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const r = await fetch(JB + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!r.ok) { const err = new Error((j && j.message) || "JSONBin " + r.status); err.status = r.status; throw err; }
    return j;
  }
  // FOCO2- codes: the key travels encrypted (AES-GCM, key from a 6-digit PIN with PBKDF2). Old FOCO- codes still work.
  const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const ub64u = (x) => { x = x.replace(/-/g, "+").replace(/_/g, "/"); while (x.length % 4) x += "="; return Uint8Array.from(atob(x), (c) => c.charCodeAt(0)); };
  const canLock = () => !!(window.crypto && crypto.subtle && window.TextEncoder);
  async function pinKey(pin, salt) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(pin)), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function lockedCode(c, pin) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await pinKey(pin, salt), new TextEncoder().encode(JSON.stringify({ k: c.key, b: c.bin, h: c.hdr }))));
    const all = new Uint8Array(28 + ct.length); all.set(salt); all.set(iv, 16); all.set(ct, 28);
    return "FOCO2-" + b64u(all);
  }
  async function openLocked(code, pin) {
    try {
      const all = ub64u(String(code).trim().replace(/^FOCO2-/i, ""));
      const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(16, 28) }, await pinKey(pin, all.slice(0, 16)), all.slice(28));
      const o = JSON.parse(new TextDecoder().decode(pt));
      return o && o.k && o.b ? { key: o.k, bin: o.b, hdr: o.h || "X-Master-Key" } : null;
    } catch (e) { return null; }
  }
  // three-way merge: apply only what THIS device changed (vs. the copy it last saw) on top of the newest
  // server copy, so two devices never erase each other's habits, schedule, lists or focus minutes
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const hasIds = (a) => Array.isArray(a) && a.every((x) => x && typeof x === "object" && "id" in x);
  function mergeList(base = [], mine = [], theirs = []) {
    const B = new Map(base.map((x) => [x.id, x])), M = new Map(mine.map((x) => [x.id, x]));
    const out = theirs.filter((x) => !(B.has(x.id) && !M.has(x.id))).map((x) => (M.has(x.id) && !same(M.get(x.id), B.get(x.id)) ? M.get(x.id) : x));
    for (const x of mine) if (!B.has(x.id) && !out.some((y) => y.id === x.id)) out.push(x);
    return out;
  }
  function mergeObj(base = {}, mine = {}, theirs = {}) {
    const out = { ...theirs };
    for (const k of new Set([...Object.keys(base), ...Object.keys(mine)])) if (!same(base[k], mine[k])) { if (mine[k] === undefined) delete out[k]; else out[k] = mine[k]; }
    return out;
  }
  function mergeDoc(id, base, mine, theirs) {
    if (!base || !theirs || !mine || typeof mine !== "object" || typeof theirs !== "object") return mine;
    if (id === "focus") { // minutes add up: my new minutes go on top of the other device's
      const B = base.log || {}, M = mine.log || {}, out = { ...(theirs.log || {}) };
      for (const k of new Set([...Object.keys(B), ...Object.keys(M)])) { const d = (M[k] || 0) - (B[k] || 0); if (d) out[k] = Math.max(0, (out[k] || 0) + d); }
      return { ...theirs, log: out };
    }
    const out = { ...theirs };
    for (const k of new Set([...Object.keys(base), ...Object.keys(mine)])) {
      if (same(base[k], mine[k])) continue;
      if (hasIds(mine[k]) && hasIds(theirs[k]) && hasIds(base[k] || [])) out[k] = mergeList(base[k] || [], mine[k], theirs[k]);
      else if (k === "log" && mine[k] && theirs[k] && typeof mine[k] === "object") out[k] = mergeObj(base[k] || {}, mine[k], theirs[k]);
      else if (mine[k] === undefined) delete out[k]; else out[k] = mine[k];
    }
    return out;
  }
  const syncInfo = { last: 0, pend: 0, now: null };
  function remoteDb(cfg) {
    let docs = {}, version = 0, wtag = "", subs = [], pending = [], flushing = false;
    try { const c = JSON.parse(localStorage.getItem("foco-sync-cache") || "null"); if (c && c.bin === cfg.bin) { docs = c.docs || {}; version = c.version || 0; wtag = c.w || ""; pending = Array.isArray(c.pending) ? c.pending.filter((o) => o && typeof o.id === "string") : []; } } catch (e) {}
    const cache = () => { try { localStorage.setItem("foco-sync-cache", JSON.stringify({ bin: cfg.bin, docs, version, w: wtag, pending })); syncInfo.pend = pending.length; } catch (e) {} };
    const view2 = () => { const d = { ...docs }; for (const o of pending) { if (o.del) delete d[o.id]; else d[o.id] = o.v; } return d; };
    let lastSig = null;   // repaint only when the data really changed: no flashes when a sync brings nothing new
    const emit = () => { const d = view2(); const sig = JSON.stringify(d); if (sig === lastSig) return; lastSig = sig; const snap = { docs: Object.entries(d).map(([id, v]) => ({ id, data: () => v })) }; subs.forEach((f) => f(snap)); };
    const latest = cfg.sb ? sbLatest : async () => { const rec = await jb("GET", `/b/${cfg.bin}/latest`, cfg, undefined, { "X-Bin-Meta": "false" }); return { docs: (rec && rec.docs) || {}, v: (rec && rec.v) || 0, w: (rec && rec.w) || "" }; };
    async function pull() {
      try { const r = await latest(); if (r.w !== wtag || r.v !== version) { docs = r.docs; version = r.v; wtag = r.w; cache(); emit(); } else emit(); setSync("on", "Sincronizado"); syncInfo.last = Date.now(); }
      catch (e) { syncInfo.err = cfg.sb ? sbWhy(e) : ""; setSync("err", cfg.sb ? sbShort(e) : e.status === 401 || e.status === 403 ? "Llave sin permiso" : "Sin conexión"); emit(); }
    }
    async function flush() {
      if (flushing) return; flushing = true;
      try {
        while (pending.length) {
          const ops = pending.slice(), r = await latest(), next = { ...r.docs };
          for (const o of ops) { if (o.del) delete next[o.id]; else next[o.id] = "base" in o ? mergeDoc(o.id, o.base, o.v, next[o.id]) : o.v; }
          const w = rid();
          if (cfg.sb) {
            // the database refuses a save based on an old copy: then read again and apply our changes on top
            if (!(await sbPut(r, { app: SB_APP, w, docs: next }))) { const c = await latest(); docs = c.docs; version = c.v; wtag = c.w; continue; }
          } else {
            await jb("PUT", `/b/${cfg.bin}`, cfg, { app: "FOCO", v: r.v + 1, w, docs: next });
            await new Promise((ok) => setTimeout(ok, 350 + Math.random() * 400));
            const chk = await latest();
            if (chk.w !== w) { docs = chk.docs; version = chk.v; wtag = chk.w; continue; }
          }
          docs = next; version = r.v + 1; wtag = w; pending.splice(0, ops.length); cache(); emit(); setSync("on", "Sincronizado"); syncInfo.last = Date.now();
        }
      } catch (e) { syncInfo.err = cfg.sb ? sbWhy(e) : ""; setSync("err", cfg.sb && e.status === 401 ? "Vuelve a entrar · guardado aquí" : "Sin conexión · reintentando"); setTimeout(flush, cfg.sb && e.status === 401 ? 120000 : 15000); }
      finally { flushing = false; }
    }
    const queue = (op) => { pending.push(op); cache(); emit(); setSync("on", navigator.onLine === false ? "Sin internet · se guardará al volver" : "Guardando…"); flush(); return Promise.resolve(); };
    syncInfo.now = () => (pending.length ? flush() : pull());
    window.addEventListener("online", () => { if (pending.length) flush(); else pull(); });
    setInterval(() => { if (document.visibilityState === "visible" && !pending.length) pull(); }, 60000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && !pending.length) pull(); });
    return { collection: () => ({
      onSnapshot(fn) { subs.push(fn); setTimeout(() => { if (Object.keys(docs).length || pending.length) emit(); if (pending.length) flush(); else pull(); }, 0); return () => {}; },
      doc: (id) => ({ set: (v) => { const b = view2()[id]; return queue(b ? { id, v: JSON.parse(JSON.stringify(v)), base: JSON.parse(JSON.stringify(b)) } : { id, v: JSON.parse(JSON.stringify(v)) }); }, delete: () => queue({ id, del: true }) }),
    }) };
  }
  async function createBin(key) {
    let last = null;
    for (const hdr of ["X-Master-Key", "X-Access-Key"]) {
      try { const r = await jb("POST", "/b", { key, hdr }, { app: "FOCO", v: 1, docs: allDocs() }, { "X-Bin-Name": "FOCO", "X-Bin-Private": "true" }); return { key, hdr, bin: r.metadata.id }; }
      catch (e) { last = e; if (e.status !== 401 && e.status !== 403) break; }
    }
    throw last;
  }
  // what this device has that the account doesn't yet: tasks, habits, lists, blocks, dates, focus minutes, mood
  function addLocal(remote) {
    const local = allDocs(); let added = 0;
    const next = { ...remote };

    for (const [k, v] of Object.entries(local)) if (/^[th]_/.test(k) && !(k in next)) { next[k] = v; added++; }
    if (local.lists && local.lists.items) { const have = new Set(((next.lists || {}).items || []).map((l) => l.id)); const extra = local.lists.items.filter((l) => !have.has(l.id) && !String(l.id).startsWith("l-")); if (extra.length || !next.lists) { next.lists = { items: [...((next.lists || {}).items || []), ...extra] }; added += extra.length; } }
    if (local.blocks && local.blocks.items && local.blocks.items.length) { const have = new Set(((next.blocks || {}).items || []).map((b) => b.id)); const extra = local.blocks.items.filter((b) => !have.has(b.id)); if (extra.length) { next.blocks = { items: [...((next.blocks || {}).items || []), ...extra] }; added += extra.length; } }
    { const A = ((local.plantillas || {}).items || []), B = ((next.plantillas || {}).items || []), have = new Set(B.map((b) => b.id)), extra = A.filter((b) => !have.has(b.id)); if (extra.length) { next.plantillas = { items: [...B, ...extra] }; added += extra.length; } }
    if (local.dias && local.dias.items && local.dias.items.length) { const have = new Set(((next.dias || {}).items || []).map((b) => b.id)); const extra = local.dias.items.filter((b) => !have.has(b.id)); if (extra.length) { next.dias = { items: [...((next.dias || {}).items || []), ...extra] }; added += extra.length; } }
    for (const k of ["focus", "mood"]) { const a = (local[k] || {}).log || {}, b = (next[k] || {}).log || {}; const m = { ...a, ...b }; for (const d of Object.keys(a)) if (k === "focus" && b[d] != null) m[d] = Math.max(a[d], b[d]); if (Object.keys(m).length !== Object.keys(b).length) { next[k] = { log: m }; added++; } }
    return { next, added };
  }
  function sbSheet(cfg) {
    const ses = getSb();
    if (ses) return openSheet("Sincronizar equipos", `<p class="muted" style="margin-top:0;font-size:14px;color:var(--ink)">Tus datos se guardan en <b>tu Supabase</b> con la cuenta <b>${esc(ses.email || "")}</b>. Solo tú puedes verlos.</p>
      <div class="sync-stat" id="syncStat"></div>
      <button class="btn wide" type="button" id="syncNow" style="width:100%;margin-bottom:12px">↻ Sincronizar ahora</button>
      <p class="muted" style="font-size:14px;color:var(--ink)"><b>En tu otro equipo:</b> abre FOCO → Más → Sincronizar y entra con el mismo correo y contraseña.</p>
      <div class="actions"><button class="btn" type="button" id="sbOut">Cerrar sesión</button></div>`, () => {
      const ago = (t) => { if (!t) return "todavía no"; const s2 = Math.round((Date.now() - t) / 1000); return s2 < 10 ? "justo ahora" : s2 < 60 ? `hace ${s2} s` : s2 < 3600 ? `hace ${Math.round(s2 / 60)} min` : `hace ${Math.round(s2 / 3600)} h`; };
      const paint2 = () => { const el = $("syncStat"); if (!el) return clearInterval(iv); const st = $("sync").dataset.full || $("sync").textContent, bad = /err/.test($("sync").className); el.innerHTML = `<span class="dot ${$("sync").className.replace("sync", "").trim()}"></span><b>${esc(st)}</b><small>${bad && syncInfo.err ? esc(syncInfo.err) : `Última sincronización: ${ago(syncInfo.last)}${syncInfo.pend ? ` · ${syncInfo.pend} cambio${syncInfo.pend === 1 ? "" : "s"} por subir` : ""}`}</small>`; };
      const iv = setInterval(paint2, 1000); paint2();
      $("syncNow").onclick = async () => { $("syncNow").textContent = "Sincronizando…"; buzz(8); try { if (syncInfo.now) await syncInfo.now(); } catch (e) {} setTimeout(() => { if ($("syncNow")) $("syncNow").textContent = "↻ Sincronizar ahora"; paint2(); }, 600); };
      // closing the session keeps everything on this device (also changes not uploaded yet)
      $("sbOut").onclick = async () => {
        if ($("sbOut").dataset.armed !== "1") { $("sbOut").dataset.armed = "1"; $("sbOut").textContent = "¿Seguro? Toca otra vez"; return; }
          await pushOff();
        try { const old = localStorage.getItem("foco-v1"); if (old) localStorage.setItem("foco-v1-antes-desconectar", old); localStorage.setItem("foco-v1", JSON.stringify({ lists, tasks, habits, focus: focusLog, mood: moodLog, blocks, dias, plants })); }
        catch (e) { toast("No pude guardar una copia en este equipo. No cambié nada."); return; }
        sbAuth("logout", {}).catch(() => {});
        setSb(null); try { localStorage.removeItem("foco-sync-cache"); } catch (e) {} location.reload();
      };
    });
    openSheet("Sincronizar equipos", `<p class="muted" style="margin-top:0;font-size:14px;color:var(--ink)">Guarda FOCO en <b>tu Supabase</b> y tenlo igual en el celular y la laptop. Entra con tu correo y una contraseña; en cada equipo se hace una sola vez.</p>
      ${cfg ? `<p class="muted" style="font-size:14px;color:var(--ink)">Ahora usas JSONBin. Al entrar, <b>todo lo de este equipo pasa a Supabase</b> (se junta con lo que ya tengas ahí; no se borra nada).</p>` : ""}
      <div class="sb-form"><input class="in" id="sbMail" type="email" inputmode="email" autocomplete="username" placeholder="tu@correo.com" aria-label="Correo">
      <input class="in" id="sbPass" type="password" autocomplete="current-password" placeholder="Contraseña (mínimo 6)" aria-label="Contraseña">
      <div class="actions"><button class="btn primary" type="button" id="sbIn">Entrar</button><button class="btn" type="button" id="sbUp">Crear cuenta</button></div></div>
      <p class="muted" id="codeMsg" style="font-size:14px" aria-live="polite"></p>
      <button type="button" class="btn wide olv" id="sbOlv">Olvidé mi contraseña</button>
      <p class="muted" style="font-size:12.5px">Si ya tienes cuenta en ese Supabase (la de CAJA o tu consejero financiero), usa el mismo correo y contraseña. Tu contraseña no se guarda en este equipo.</p>
      <p class="muted" style="font-size:12.5px"><button type="button" class="linkish" id="jbView">${cfg ? "Ver mi conexión JSONBin" : "Usar JSONBin (antiguo)"}</button></p>`, () => {
      $("jbView").onclick = () => { window.__jbView = true; syncSheet(); };
      const go = async (mode) => {
        const email = $("sbMail").value.trim(), pass = $("sbPass").value, msg = $("codeMsg"), btn = $(mode === "up" ? "sbUp" : "sbIn"), lbl = btn.textContent;
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = "Escribe tu correo completo."; return; }
        if (pass.length < 6) { msg.textContent = "La contraseña debe tener al menos 6 caracteres."; return; }
        btn.disabled = true; btn.textContent = mode === "up" ? "Creando…" : "Entrando…";
        const prev = getSb();
        try {
          const j = mode === "up" ? await sbAuth("signup", { email, password: pass }) : await sbAuth("token?grant_type=password", { email, password: pass });
          if (!j || !j.access_token) { msg.innerHTML = `Te mandé un correo a <b>${esc(email)}</b> para confirmar la cuenta. Ábrelo, toca el enlace y luego vuelve aquí y toca <b>Entrar</b>.`; return; }
          btn.textContent = "Subiendo tus datos…";
          try { const old = localStorage.getItem("foco-v1"); if (old) localStorage.setItem("foco-v1-antes-supabase", old); } catch (e) {}
          sbKeep(j);
          let done = false;
          for (let i = 0; i < 5 && !done; i++) {
            const r = await sbLatest(), { next, added } = addLocal(r.docs);
            if (!r.none && !added) { done = true; break; }
            done = await sbPut(r, { app: SB_APP, w: rid(), docs: r.none ? { ...allDocs(), ...next } : next });
          }
          if (!done) throw new Error("Otro equipo estaba guardando al mismo tiempo. Vuelve a tocar Entrar.");
          const oj = localStorage.getItem("foco-jsonbin"); if (oj) { localStorage.setItem("foco-jsonbin-antes", oj); setJb(null); }
          try { localStorage.removeItem("foco-sync-cache"); } catch (e) {}
          location.reload();
        } catch (e) { setSb(prev); msg.textContent = e.status !== undefined ? sbWhy(e) : String(e.message || e); }
        finally { if (document.body.contains(btn)) { btn.disabled = false; if (/…$/.test(btn.textContent)) btn.textContent = lbl; } }
      };
      $("sbOlv").onclick = async () => {
        const email = $("sbMail").value.trim(), msg = $("codeMsg"), b = $("sbOlv");
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = "Escribe tu correo arriba y vuelve a tocar «Olvidé mi contraseña»."; $("sbMail").focus(); return; }
        b.disabled = true;
        try { await sbAuth("recover?redirect_to=" + encodeURIComponent("https://josearg0311-sudo.github.io/PAPOTAS/consejero/"), { email }); msg.textContent = `Si ${email} tiene cuenta, te llegará un correo. Abre el enlace: se abre CrediCero y ahí eliges tu contraseña nueva. Sirve para CAJA, FOCO, CrediCero y Modo Bestia. Revisa también spam.`; }
        catch (e) { msg.textContent = e.status === 429 ? "Ya pediste varios correos. Espera una hora y vuelve a intentarlo." : e.status !== undefined ? sbWhy(e) : "No se pudo enviar. Revisa tu internet."; }
        finally { b.disabled = false; }
      };
      $("sbIn").onclick = () => go("in"); $("sbUp").onclick = () => go("up");
      $("sbPass").addEventListener("keydown", (e) => { if (e.key === "Enter") go("in"); });
    });
  }
  function syncSheet() {
    const cfg = getJb();
    if (!window.claude && (getSb() || !window.__jbView)) return sbSheet(cfg);
    if (window.claude) return openSheet("Sincronizar con JSONBin", `<p class="muted" style="margin-top:0;font-size:14px;color:var(--ink)">Esta versión de FOCO está en claude.ai y ya se sincroniza sola con tu cuenta de Claude: abre este mismo link en tus otros dispositivos.</p><p class="muted" style="font-size:14px;color:var(--ink)">JSONBin funciona en la <b>versión instalada</b> de FOCO (la que publicas en Netlify), porque claude.ai no deja que sus páginas se conecten a otros sitios.</p>`);
    if (cfg) return openSheet("Sincronizar con JSONBin", `<p class="muted" style="margin-top:0;font-size:14px;color:var(--ink)">Conectado a tu JSONBin (bin <b>${esc(cfg.bin)}</b>). Para otro dispositivo, abre FOCO allí → Más → Sincronizar y pega este código:</p>
      <div class="sync-stat" id="syncStat"></div>
      <button class="btn wide" type="button" id="syncNow" style="width:100%;margin-bottom:12px">↻ Sincronizar ahora</button>
      <div class="code-box" id="codeBox">${canLock() ? "Generando código protegido…" : esc(linkCode(cfg))}</div>
      <div class="pin-box" id="pinWrap" ${canLock() ? "" : "hidden"}><span>PIN</span><b id="pinBox">······</b><small>Escríbelo a mano en el otro dispositivo. No lo envíes junto con el código.</small></div>
      <div class="actions"><button class="btn primary" type="button" id="copyCode">Copiar código</button><button class="btn" type="button" id="unlink">Desconectar</button></div>
      <p class="muted" style="font-size:12.5px">El código va cifrado con el PIN: sin el PIN no sirve.${canLock() ? ` <button type="button" class="linkish" id="classicCode">Usar código clásico</button> (versiones antiguas de FOCO; no lleva PIN).` : ""}</p>`, () => {
      let shown = linkCode(cfg);
      if (canLock()) {
        const pin = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
        lockedCode(cfg, pin).then((c) => { shown = c; if ($("codeBox")) { $("codeBox").textContent = c; $("pinBox").textContent = pin; } }).catch(() => { if ($("codeBox")) { $("codeBox").textContent = shown; $("pinWrap").hidden = true; } });
        $("classicCode").onclick = () => { shown = linkCode(cfg); $("codeBox").textContent = shown; $("pinWrap").hidden = true; };
      }
      $("copyCode").onclick = async () => { try { await navigator.clipboard.writeText(shown); $("copyCode").textContent = "Copiado ✓"; } catch (e) { const r = document.createRange(); r.selectNodeContents($("codeBox")); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(r); $("copyCode").textContent = "Selecciónalo y cópialo"; } };
      const ago = (t) => { if (!t) return "todavía no"; const s2 = Math.round((Date.now() - t) / 1000); return s2 < 10 ? "justo ahora" : s2 < 60 ? `hace ${s2} s` : s2 < 3600 ? `hace ${Math.round(s2 / 60)} min` : `hace ${Math.round(s2 / 3600)} h`; };
      const paint2 = () => { const el = $("syncStat"); if (!el) return clearInterval(iv); const st = $("sync").dataset.full || $("sync").textContent; el.innerHTML = `<span class="dot ${$("sync").className.replace("sync", "").trim()}"></span><b>${esc(st)}</b><small>Última sincronización: ${ago(syncInfo.last)}${syncInfo.pend ? ` · ${syncInfo.pend} cambio${syncInfo.pend === 1 ? "" : "s"} por subir` : ""}</small>`; };
      const iv = setInterval(paint2, 1000); paint2();
      $("syncNow").onclick = async () => { $("syncNow").textContent = "Sincronizando…"; buzz(8); try { if (syncInfo.now) await syncInfo.now(); } catch (e) {} setTimeout(() => { if ($("syncNow")) $("syncNow").textContent = "↻ Sincronizar ahora"; paint2(); }, 600); };
      $("unlink").onclick = () => { if ($("unlink").dataset.armed !== "1") { $("unlink").dataset.armed = "1"; $("unlink").textContent = "¿Seguro? Toca otra vez"; return; } setJb(null); try { localStorage.removeItem("foco-sync-cache"); } catch (e) {} location.reload(); };
    });
    openSheet("Sincronizar con JSONBin", `<p class="muted" style="margin-top:0;font-size:14px;color:var(--ink)"><b>Primer dispositivo:</b> pega tu X-Master-Key de jsonbin.io (API Keys). FOCO crea un bin privado con tus datos.</p>
      <div class="sync-in"><input class="in" id="keyIn" type="password" placeholder="$2a$10$…" autocomplete="off" aria-label="X-Master-Key"><button class="btn primary" type="button" id="mkBin">Conectar</button></div>
      <p class="muted" style="font-size:14px;color:var(--ink);margin-top:16px"><b>¿Ya lo conectaste en otro?</b> Pega el código de enlace:</p>
      <div class="sync-in"><input class="in" id="codeIn" placeholder="FOCO2-…" autocomplete="off" aria-label="Código de enlace"><input class="in pin-in" id="pinIn" inputmode="numeric" maxlength="6" placeholder="PIN" autocomplete="off" aria-label="PIN del código"><button class="btn primary" type="button" id="useCode">Conectar</button></div>
      <p class="muted" id="codeMsg" style="font-size:13px"></p><p class="muted" style="font-size:12.5px">Tu llave se guarda solo en este dispositivo.</p>`, () => {
      $("mkBin").onclick = async () => {
        const key = $("keyIn").value.trim(); if (key.length < 20) { $("codeMsg").textContent = "Esa llave está incompleta."; return; }
        $("mkBin").textContent = "Creando…";
        try { const c = await createBin(key); setJb(c); try { localStorage.removeItem("foco-sync-cache"); } catch (e) {} location.reload(); }
        catch (e) { $("mkBin").textContent = "Conectar"; $("codeMsg").textContent = e.status === 401 || e.status === 403 ? "JSONBin no aceptó esa llave." : "No se pudo conectar con JSONBin (" + (e.message || "error") + ")."; }
      };
      $("useCode").onclick = async () => {
        const raw = $("codeIn").value.trim(); let c = null;
        if (/^FOCO2-/i.test(raw)) {
          if (!canLock()) { $("codeMsg").textContent = "Este navegador no puede abrir códigos protegidos. Pide un código clásico en el otro dispositivo."; return; }
          const pin = $("pinIn").value.trim();
          if (!/^\d{6}$/.test(pin)) { $("codeMsg").textContent = "Escribe el PIN de 6 dígitos que muestra el otro dispositivo."; return; }
          $("useCode").textContent = "Verificando…"; c = await openLocked(raw, pin);
          if (!c) { $("useCode").textContent = "Conectar"; $("codeMsg").textContent = "El PIN no coincide con ese código. Revisa los 6 dígitos."; return; }
        } else c = readLink(raw);
        if (!c) { $("codeMsg").textContent = "Ese código no es válido. Cópialo completo desde el otro dispositivo."; return; }
        $("useCode").textContent = "Conectando…";
        try {
          const rec = (await jb("GET", `/b/${c.bin}/latest`, c, undefined, { "X-Bin-Meta": "false" })) || {};
          if (rec.app && rec.app !== "FOCO") throw new Error("not foco");
          // keep what this device already had: add local tasks/habits the bin doesn't have yet
          const { next, added } = addLocal(rec.docs || {});
          if (added) await jb("PUT", `/b/${c.bin}`, c, { app: "FOCO", v: (rec.v || 0) + 1, w: Math.random().toString(36).slice(2), docs: next });
          setJb(c); try { localStorage.removeItem("foco-sync-cache"); } catch (e) {} location.reload();
        }
        catch (e) { $("useCode").textContent = "Conectar"; $("codeMsg").textContent = "No pude abrir tus datos con ese código."; }
      };
    });
  }

  // ---------- install (hosted version) ----------
  let installEvt = null;
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (!standalone() && !window.claude) $("installBtn").hidden = false;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; $("installBtn").hidden = false; });
  window.addEventListener("appinstalled", () => { installEvt = null; $("installBtn").hidden = true; closeSheet(); toast("¡FOCO quedó instalada! 🎉"); });
  async function doInstall() {
    if (!installEvt) return installSheet();
    installEvt.prompt(); let ok = false; try { ok = (await installEvt.userChoice).outcome === "accepted"; } catch (e) {}
    installEvt = null; if (ok) { $("installBtn").hidden = true; closeSheet(); } else installSheet();
  }
  function platform() {
    const ua = navigator.userAgent;
    if (window.claude) return "claude";
    if (/FBAN|FBAV|Instagram|WhatsApp|Line\/|TikTok|; wv\)/i.test(ua)) return "inapp";
    if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return /CriOS|FxiOS|EdgiOS/.test(ua) ? "ios-other" : "ios";
    if (/SamsungBrowser/.test(ua)) return "samsung";
    if (/Android/.test(ua)) return /Firefox/.test(ua) ? "android-ff" : "android";
    if (/Firefox/.test(ua)) return "desk-ff";
    if (/Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) return "mac-safari";
    return "desk";
  }
  const INSTALL_STEPS = {
    claude: ["Aquí dentro de Claude no se puede instalar. Abre tu link de <b>Netlify</b> (por ejemplo foco-jose.netlify.app) en el navegador de tu celular.", "Ahí toca el botón <b>Instalar</b> de arriba."],
    inapp: ["Estás viendo FOCO dentro de otra app (WhatsApp, Instagram…), y ahí no se puede instalar.", "Toca el menú <b>⋮</b> o <b>⋯</b> de arriba y elige <b>Abrir en Chrome</b> (o en Safari en iPhone).", "Ya en el navegador, toca <b>Instalar</b>."],
    ios: ["Toca el botón <b>Compartir</b> (el cuadrado con la flecha ⬆) abajo o arriba en Safari.", "Baja y elige <b>Agregar a pantalla de inicio</b>.", "Toca <b>Agregar</b>. FOCO aparece con su ícono como una app."],
    "ios-other": ["Toca el botón <b>Compartir</b> (⬆) de tu navegador.", "Elige <b>Agregar a pantalla de inicio</b>. Si no aparece, abre el link en <b>Safari</b> y hazlo desde ahí."],
    android: ["Toca el menú <b>⋮</b> arriba a la derecha de Chrome.", "Elige <b>Instalar app</b> (o <b>Agregar a pantalla principal</b> → <b>Instalar</b>).", "Si no aparece la opción, recarga la página una vez y espera unos segundos."],
    samsung: ["Toca el menú <b>☰</b> abajo a la derecha.", "Elige <b>Agregar página a</b> → <b>Pantalla de inicio</b>."],
    "android-ff": ["Toca el menú <b>⋮</b> de Firefox.", "Elige <b>Instalar</b> o <b>Agregar a pantalla de inicio</b>. Funciona mejor en <b>Chrome</b>."],
    desk: ["En Chrome o Edge, busca el ícono de <b>instalar</b> (una pantallita con flecha) al final de la barra de direcciones.", "O abre el menú <b>⋮</b> → <b>Transmitir, guardar y compartir</b> → <b>Instalar MANDO</b> (en Edge: <b>Aplicaciones → Instalar este sitio como aplicación</b>)."],
    "desk-ff": ["Firefox en computadora no instala apps web.", "Abre el mismo link en <b>Chrome</b> o <b>Edge</b> y toca <b>Instalar</b>."],
    "mac-safari": ["En Safari, menú <b>Archivo</b> → <b>Agregar al Dock</b>.", "O ábrelo en Chrome y toca el ícono de instalar en la barra de direcciones."],
  };
  async function installChecks() {
    const out = [];
    out.push([location.protocol === "https:" || location.hostname === "localhost", location.protocol === "https:" || location.hostname === "localhost" ? "Conexión segura (https)" : "Se necesita un link https (el de Netlify lo es); abriste el archivo directamente"]);
    let man = null;
    try { const l = document.querySelector('link[rel="manifest"]'); const r = await fetch(l.href, { cache: "no-store" }); man = r.ok ? await r.json() : null; } catch (e) {}
    out.push([!!man, man ? "Archivo de app (manifest) encontrado" : "No encuentro manifest.webmanifest: sube a Netlify la CARPETA completa, no solo index.html"]);
    let icon = false; try { const r = await fetch("icon-192-n6.png", { cache: "no-store" }); icon = r.ok && (r.headers.get("content-type") || "").includes("image"); } catch (e) {}
    out.push([icon, icon ? "Ícono de la app encontrado" : "No encuentro los íconos (icon-192-n6.png): sube la carpeta completa"]);
    let swOk = false; try { swOk = !!(navigator.serviceWorker && (await navigator.serviceWorker.getRegistration())); } catch (e) {}
    out.push([swOk, swOk ? "Modo sin conexión activo" : "El modo sin conexión aún no se activa (recarga la página una vez)"]);
    return out;
  }
  function installSheet() {
    if (standalone()) return toast("Ya estás usando FOCO instalada ✓");
    const pf = platform();
    openSheet("Instalar MANDO", `${installEvt ? `<button class="btn primary" type="button" id="instNow" style="width:100%;margin-bottom:14px">⬇ Instalar ahora</button><p class="muted" style="font-size:13px;margin:-6px 0 12px">¿No funciona el botón? Hazlo a mano:</p>` : `<p class="inst-note">Tu navegador no muestra el botón automático, pero puedes instalarla en 2 o 3 toques:</p>`}
      <ol class="inst-steps">${INSTALL_STEPS[pf].map((t) => `<li><span>${t}</span></li>`).join("")}</ol>
      ${pf === "claude" ? "" : `<h4 class="sheet-sub">Revisión de este sitio</h4><div class="diag" id="diag"><div>Revisando…</div></div>`}`, async () => {
      if ($("instNow")) $("instNow").onclick = doInstall;
      if (pf === "claude") return;
      const res = await installChecks(); const d = $("diag"); if (!d) return;
      d.innerHTML = res.map(([ok, t]) => `<div class="${ok ? "ok" : "bad"}">${esc(t)}</div>`).join("") + (res.every((r) => r[0]) && !installEvt ? `<div class="ok">Todo está en orden: sigue los pasos de arriba</div>` : "");
    });
  }

  // ---------- search ----------
  function searchSheet(q0 = "") {
    openSheet("Buscar", `<div class="srch">${svgI("search")}<input class="in" id="sIn" placeholder="Tareas, notas, pasos, hábitos…" value="${esc(q0)}" autocomplete="off" aria-label="Buscar"></div><div class="sres" id="sRes"></div>`, () => {
      const run = () => {
        const q = norm($("sIn").value); const box = $("sRes"); if (!box) return;
        if (!q) { box.innerHTML = `<p class="muted" style="font-size:13.5px;margin:4px 2px">Escribe para buscar en todo FOCO.</p>`; return; }
        const hl = (t) => { const n = norm(t), i = n.indexOf(q); return i < 0 ? esc(t) : esc(t.slice(0, i)) + "<mark>" + esc(t.slice(i, i + q.length)) + "</mark>" + esc(t.slice(i + q.length)); };
        const ts = tasks.filter((x) => norm(x.title).includes(q) || norm(x.notes).includes(q) || (x.sub || []).some((s2) => norm(s2.t).includes(q)) || norm((listOf(x.list) || {}).name).includes(q)).sort(sortTasks).slice(0, 30);
        const hs = habits.filter((h) => norm(h.name).includes(q));
        const bs = blocks.filter((b) => norm(b.title).includes(q) || norm(b.place).includes(q));
        box.innerHTML = (ts.length || hs.length || bs.length) ? bs.map((b) => `<button class="sr-h" type="button" data-blk="${esc(b.id)}"><span style="font-size:22px">🗓</span><span><b>${hl(b.title)}</b><small>Horario fijo · ${WEEK_ORDER.filter((d) => b.days.includes(d)).map((d) => DAY1[d]).join(" ")} · ${b.start}–${b.end}</small></span></button>`).join("") + hs.map((h) => `<button class="sr-h" type="button" data-habdetail="${esc(h.id)}"><span style="font-size:22px">${esc(h.emoji)}</span><span><b>${hl(h.name)}</b><small>Hábito · 🔥 ${streak(h)}</small></span></button>`).join("") + ts.map((x) => taskRow(x).replace(`<span class="t-title">${esc(x.title)}</span>`, `<span class="t-title">${hl(x.title)}</span>`)).join("")
          : `<p class="muted" style="font-size:13.5px;margin:4px 2px">Nada con “${esc($("sIn").value)}”.</p>`;
      };
      $("sIn").addEventListener("input", run); run(); setTimeout(() => $("sIn") && $("sIn").focus(), 250);
      $("sheetBody").addEventListener("click", (e) => { const b = e.target.closest("[data-toggle]"); if (b) setTimeout(run, 60); });
    });
  }


  // ---------- avisos con la app cerrada ----------
  const PU = { app: "foco", k: "foco-push", h: "", ocu: false };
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
    if (p === "denied") return "Los avisos de FOCO están bloqueados. Ábrelos en los ajustes de tu celular: Notificaciones, FOCO.";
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
  ["foco-puente", "foco-puente-salen"].forEach((k) => puSet(k, null));
  const puTodo = () => { pushUp().catch(() => {}); };
  setTimeout(puTodo, 4000); setInterval(() => { if (document.visibilityState === "visible") puTodo(); }, 60000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") setTimeout(puTodo, 1500); else pushUp().catch(() => {}); });

  function pushAgenda() {
    const o = [], ya = Date.now() / 1000 + 30, pon = (seg, k, t, b) => { if (seg > ya && seg < ya + 40 * 86400) o.push([seg, String(k).slice(-20), String(t).slice(0, 80), String(b || "").slice(0, 200)]); };
    for (const x of tasks) {
      if (x.done || !x.due || x.remind === -1) continue;
      if (!x.time) { if (isPago(x)) pon(puSeg(x.due), x.id, `Hoy vence: ${x.title}`, x.monto ? money(x.monto, x.moneda) : "Pago pendiente"); continue; }
      const at = puSeg(x.due, x.time), l = x.remind ?? 10, sub = `${timeTxt(x)}${x.place ? " · " + x.place : ""}`;
      if (l) pon(at - l * 60, x.id, `${l >= 1440 ? "Mañana" : l >= 60 ? `En ${l / 60} h` : `En ${l} min`}: ${x.title}`, sub);
      pon(at, x.id, x.title, sub || "Es la hora");
    }
    for (const x of dias) { const on = nextOcc(x), n = KIND[x.kind] ? KIND[x.kind][0] + " " : ""; pon(puSeg(puDia(-1, parseYmd(on)), "09:00"), x.id, `${n}Mañana: ${x.title}`, "Día importante"); pon(puSeg(on, "08:00"), x.id, `${n}Hoy: ${x.title}`, "Día importante"); }
    for (let i = 0; i < 10; i++) { const d = puDia(i); for (const b of blocksOn(d)) pon(puSeg(d, b.start) - 600, b.id + i, `En 10 min: ${b.title}`, `${b.start} a ${b.end}${b.place ? " · " + b.place : ""}`); }
    return o;
  }

  const NIDO = window.parent.NIDO;
  { const s = $("sheet"), ve = () => NIDO.tapa(!s.hidden); new MutationObserver(ve).observe(s, { attributes: true, attributeFilter: ["hidden"] }); }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-reto]"); if (b) window.parent.NIDO.reto(b.dataset.reto); });
  $("main").addEventListener("click", (e) => { if (e.target.closest(".dayinfo[data-gira]")) { e.stopPropagation(); window.parent.NIDO.giraHoy?.(); } });
  window.APP = {
    cabeza: () => cabezaH(),
    copia: () => ({ app: "FOCO", version: 1, docs: allDocs() }), repone: async (j) => { await store.replaceAll(j.docs); render(true); },
    habEl: (d) => { const L = habits.filter((h) => isScheduled(h, d) && (!h.created || ymd(new Date(h.created)) <= d || doneOn(h, d))); return !!habits.length && L.every((h) => doneOn(h, d)); },
    habHoy: () => { const S = todayStats(); return { n: S.hs.length, ok: S.hDone, hay: habits.length }; },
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
    fotos: () => tasks.map((x) => x.foto).filter(Boolean), plantillas: () => plants, ponPlantillas: (L) => store.setPlants(L),
    deDia: (d) => tasks.filter((x) => x.due === d && isTodo(x) && !isPago(x)).sort((a, b) => ((a.time || "99") < (b.time || "99") ? -1 : 1)).map((x) => ({ t: x.title, h: x.time || "" })),
    aparta: async (title, monto, due, time, sub, foto) => { const id = uid("t"); await store.setTask({ id, title: cap1(title), kind: monto ? "pago" : "", list: null, monto: monto || null, moneda: "PEN", due: due || null, time: (due && time) || null, end: null, place: "", remind: time ? 10 : monto ? 1440 : 0, prio: false, rep: "", notes: "", sub: (sub || []).map((t) => ({ t, d: false })), foto: foto || "", done: false, created: Date.now() }); return id; },
    evento: async ({ t, f, h, e }) => { const id = uid("t"); await store.setTask({ id, title: cap1(t), kind: "evento", list: null, monto: null, moneda: "PEN", due: f, time: h, end: e, place: "", remind: 10, prio: false, rep: "", notes: "", sub: [], done: false, created: Date.now() }); return id; },
    borra: async (id) => { const x = tasks.find((y) => y.id === id || y.id === "t_" + id); if (x) await store.delTask(x.id); },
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
  let notifOn = ls.get("foco-notif", "0") === "1";
  const notifPerm = () => (!("Notification" in window) ? "none" : Notification.permission);
  async function setReminders(on) {
    return window.parent.NIDO.avisos();
    if (!on) { notifOn = false; ls.set("foco-notif", "0"); await pushOff(); toast("Recordatorios apagados"); return; }
    toast("Activando los avisos…");
    const mal = await pushOn();
    notifOn = true; ls.set("foco-notif", "1");
    if (!mal) { toast("Avisos activados. Te llegan aunque MANDO esté cerrada."); pushTest(); }
    else toast(notifPerm() === "granted" ? `${mal} Mientras tanto te aviso con MANDO abierta.` : mal, null, 9000);
    checkReminders();
  }
  async function notify(title, body, tag) {
    let shown = false;
    if (pushMine()) return true;              // ya llega desde la nube: no se repite
    if ("Notification" in window && Notification.permission === "granted") {
      try { const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration()); if (reg) { await reg.showNotification(title, { body, tag, icon: "icon-192-n6.png", badge: "favicon-48-n6.png", vibrate: [120, 60, 120] }); shown = true; } } catch (e) {}
      if (!shown) { try { new Notification(title, { body, tag, icon: "icon-192-n6.png" }); shown = true; } catch (e) {} }
    }
    return shown;
  }
  function checkReminders() {
    if (!notifOn || !store) return;
    const t = today(), now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
    let sent = {}; try { sent = JSON.parse(ls.get("foco-sent", "{}")) || {}; } catch (e) {}
    let changed = false;
    const tm = ymd(addDays(now, 1)), leadTxt = (l) => (l >= 1440 ? "mañana" : l >= 60 ? `en ${l / 60} h` : `en ${l} min`);
    const bareId = (id) => String(id).replace(/^t_/, "");
    for (const x of tasks) {
      if (x.done || !x.time || (x.due !== t && x.due !== tm) || x.remind === -1) continue;
      const at = parseYmd(x.due).getTime() + toMin(x.time) * 60000, nowT = now.getTime();
      // the "before" notice is valid until the activity starts, the "now" one for 15 minutes;
      // when the app opens late only the most recent one is shown, and every notice is shown once
      const leads = [...new Set([x.remind ?? 10, 0])].sort((a, b) => b - a), K = (l) => `${bareId(x.id)}|${x.due}|${x.time}|${l}`;
      const live = leads.filter((l) => !sent[K(l)] && nowT >= at - l * 60000 && nowT < (l ? at : at + 15 * 60000));
      for (const lead of live.slice(-1)) {
        const key = K(lead);
        for (const l of leads) if (l >= lead) sent[K(l)] = 1; changed = true;
        const head = lead ? `⏰ ${cap1(leadTxt(lead))}: ${x.title}` : `🔔 ${x.title}`;
        notify(head, `${lead >= 1440 ? nice(x.due) + " " : ""}${timeTxt(x)}${x.place ? " · " + x.place : ""}`, key);
        if (document.visibilityState === "visible") { toast(lead ? head : `🔔 Ahora: ${x.title}`, null, 12000); buzz([80, 60, 80]); blip("soft"); }
      }
    }
    for (const x of dias) {
      const on = nextOcc(x), n = daysTo(on); if (n > 1) continue;
      const key = `dia|${x.id}|${on}|${n}`; if (sent[key] || now.getHours() < 8) continue; sent[key] = 1; changed = true;
      const head = `${KIND[x.kind] ? KIND[x.kind][0] : "⭐"} ${n ? "Mañana" : "Hoy"}: ${x.title}`; notify(head, "Día importante", key);
      if (document.visibilityState === "visible") toast(head, null, 12000);
    }
    for (const b of blocksOn(t)) {
      const m = toMin(b.start), K = (l) => `${b.id}|${t}|${b.start}|${l}`;
      const live = [10, 0].filter((l) => !sent[K(l)] && nowM >= m - l && nowM < (l ? m : m + 15));
      for (const lead of live.slice(-1)) {
        const key = K(lead);
        sent[K(10)] = 1; if (!lead) sent[K(0)] = 1; changed = true;
        notify(lead ? `⏰ En 10 min: ${b.title}` : `🗓 ${b.title}`, `${b.start}–${b.end}${b.place ? " · " + b.place : ""}`, key);
        if (document.visibilityState === "visible") { toast(lead ? `⏰ En 10 min: ${b.title}` : `🗓 Empieza: ${b.title}`, null, 12000); buzz([80, 60, 80]); blip("soft"); }
      }
    }
    if (changed) { const keep = {}; for (const k of Object.keys(sent)) if (k.includes("|" + t + "|") || k.includes("|" + tm + "|") || k.startsWith("dia|")) keep[k] = 1; ls.set("foco-sent", JSON.stringify(keep)); }
  }
  setInterval(checkReminders, 20000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") setTimeout(checkReminders, 800); });

  // ---------- voice (where the browser supports it) ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  if (SR && !window.claude) {
    $("qaMic").hidden = false; $("qaMic").innerHTML = svgI("mic", 2);
    $("qaMic").addEventListener("click", () => {
      if (rec) { rec.stop(); return; }
      try { rec = new SR(); } catch (e) { rec = null; return; }
      rec.lang = "es-PE"; rec.interimResults = true; rec.maxAlternatives = 1;
      const base = $("qaIn").value.trim();
      rec.onresult = (ev) => { let txt = ""; for (const r of ev.results) txt += r[0].transcript; $("qaIn").value = (base ? base + " " : "") + txt.trim(); preview(); };
      rec.onend = () => { rec = null; $("qaMic").classList.remove("on"); $("qaIn").focus(); };
      rec.onerror = (ev) => { if (ev.error === "not-allowed") toast("Permite el micrófono para dictar."); };
      $("qaMic").classList.add("on"); buzz(10);
      try { rec.start(); } catch (e) { rec = null; $("qaMic").classList.remove("on"); }
    });
  }

  // ---------- focus timer ----------
  let timer = { mins: 25, end: null, left: 25 * 60, running: false, task: null, sound: ls.get("foco-amb", ""), sid: "" }, tick = null;
  const TKEY = "foco-timer";
  const saveTimer = () => ls.set(TKEY, JSON.stringify({ mins: timer.mins, end: timer.end, left: timer.left, running: timer.running, task: timer.task, sid: timer.sid }));
  try { const o = JSON.parse(ls.get(TKEY, "null")); if (o && o.mins > 0 && o.mins <= 240) Object.assign(timer, { mins: o.mins, end: o.end, left: Math.max(0, Math.min(o.left, o.mins * 60)), running: !!o.running && !!o.end, task: o.task || null, sid: o.sid || "" }); } catch (e) {}
  let wl = null;
  let wlAsk = null;
  async function wakeOn() {
    if (!navigator.wakeLock || wl || wlAsk || document.visibilityState !== "visible") return;
    try { wlAsk = navigator.wakeLock.request("screen"); const w = await wlAsk; wlAsk = null;
      if (!timer.running) { w.release().catch(() => {}); return; } // paused while asking
      wl = w; w.addEventListener("release", () => { if (wl === w) wl = null; });
    } catch (e) { wlAsk = null; wl = null; }
  }
  function wakeOff() { const w = wl; wl = null; try { if (w) w.release(); } catch (e) {} }
  // the screen lock is dropped by the browser when the tab hides: ask again when the person comes back
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && timer.running) wakeOn(); });
  let amb = null;
  function ambStop() { if (!amb) return; const a = amb; amb = null; try { a.g.gain.setTargetAtTime(0, a.c.currentTime, .25); setTimeout(() => { try { a.src.stop(); if (a.lfo) a.lfo.stop(); } catch (e) {} }, 900); } catch (e) {} }
  function ambStart(kind) {
    ambStop(); if (!kind) return; const c = AC(); if (!c) return;
    const n = c.sampleRate * 3, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (kind === "marron") { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = c.createBiquadFilter(), g = c.createGain(); g.gain.value = 0; let lfo = null, vol = .5;
    if (kind === "lluvia") { f.type = "bandpass"; f.frequency.value = 1500; f.Q.value = .45; vol = .3; }
    else if (kind === "olas") { f.type = "lowpass"; f.frequency.value = 520; vol = .34; lfo = c.createOscillator(); lfo.frequency.value = .09; const lg = c.createGain(); lg.gain.value = .24; lfo.connect(lg).connect(g.gain); lfo.start(); }
    else { f.type = "lowpass"; f.frequency.value = 800; vol = .6; }
    src.connect(f).connect(g).connect(c.destination); src.start(); g.gain.setTargetAtTime(vol, c.currentTime, .4);
    amb = { c, src, g, lfo };
  }
  const fmtT = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
  function stopTimerView() { clearInterval(tick); tick = null; }
  function focusSheet() {
    const opts = tasks.filter((x) => isTodo(x) && !x.done && (!x.due || x.due <= ymd(addDays(new Date(), 1)))).sort(sortTasks).slice(0, 6);
    openSheet("Modo foco", `<div class="timer">
      <div class="tring">${(() => { const c = 2 * Math.PI * 44; return `<svg viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="44"/><circle class="val" id="tVal" cx="50" cy="50" r="44" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="0"/></svg>`; })()}<div class="tt"><b id="tTime">${fmtT(timer.left)}</b><small id="tState">${timer.running ? "concentrado…" : "listo"}</small></div></div>
      <div class="t-mins">${segBtns("mins", [["15", "15"], ["25", "25"], ["50", "50"], ["90", "90"]], String(timer.mins))}<label class="t-custom"><input class="in" id="tMinIn" type="number" inputmode="numeric" min="1" max="240" value="${[15, 25, 50, 90].includes(timer.mins) ? "" : timer.mins}" placeholder="Otro" aria-label="Minutos a elección"${timer.running ? " disabled" : ""}><span>min</span></label></div>
      ${segBtns("amb", [["", "🔇 Silencio"], ["lluvia", "🌧 Lluvia"], ["olas", "🌊 Olas"], ["marron", "🍃 Ruido suave"]], timer.sound)}
      <p class="focus-on" id="tOn">${timer.task ? `Enfocado en: <b>${esc((tasks.find((t) => t.id === timer.task) || {}).title || "")}</b>` : "Elige en qué te vas a enfocar (opcional):"}</p>
      ${opts.length && !timer.running ? segBtns("ftask", [["", "Nada en especial"], ...opts.map((t) => [t.id, esc(t.title.length > 26 ? t.title.slice(0, 25) + "…" : t.title)])], timer.task || "") : ""}
      <p class="muted" style="font-size:13px;margin:0;text-align:center">Hoy ${focusLog[today()] || 0}, semana ${weekDays(today()).reduce((a, d) => a + (focusLog[d] || 0), 0)} min${navigator.wakeLock ? ". La pantalla no se apaga." : ""}</p>
      <div class="actions" style="width:100%"><button class="btn" type="button" id="tReset">Reiniciar</button><button class="btn primary" type="button" id="tGo">${timer.running ? "Pausar" : "Empezar"}</button></div></div>`, () => {
      const root = $("sheetBody");
      bindSeg(root, "mins", false, (v) => { if (timer.running) return; timer.mins = +v; timer.left = timer.mins * 60; if ($("tMinIn")) $("tMinIn").value = ""; saveTimer(); paint(); });
      if ($("tMinIn")) $("tMinIn").addEventListener("change", () => { const v = Math.round(+$("tMinIn").value); if (timer.running || !(v >= 1 && v <= 240)) { $("tMinIn").value = ""; return; } timer.mins = v; timer.left = v * 60; root.querySelectorAll('[data-seg="mins"] button').forEach((b) => b.setAttribute("aria-pressed", "false")); saveTimer(); paint(); });
      bindSeg(root, "ftask", false, (v) => { timer.task = v || null; saveTimer(); });
      bindSeg(root, "amb", false, (v) => { timer.sound = v; ls.set("foco-amb", v); if (timer.running || !v) { if (v) ambStart(v); else ambStop(); } else { ambStart(v); setTimeout(() => { if (!timer.running && amb) ambStop(); }, 2600); } });
      $("tGo").onclick = () => { if (timer.running) { timer.running = false; timer.left = Math.max(0, Math.round((timer.end - Date.now()) / 1000)); ambStop(); wakeOff(); } else { if (!timer.sid || timer.left === timer.mins * 60) timer.sid = uid("f"); timer.running = true; timer.end = Date.now() + timer.left * 1000; buzz(20); ambStart(timer.sound); wakeOn(); } saveTimer(); focusSheet(); };
      $("tReset").onclick = () => { timer.running = false; ambStop(); wakeOff(); timer.left = timer.mins * 60; timer.sid = ""; saveTimer(); focusSheet(); };
      if (timer.running) wakeOn();
      paint(); tick = setInterval(paint, 500);
    });
  }
  function paint() {
    if (timer.running) { timer.left = Math.max(0, Math.round((timer.end - Date.now()) / 1000)); if (timer.left === 0) finishFocus(); }
    const el = $("tTime"); if (!el) return;
    el.textContent = fmtT(timer.left);
    const c = 2 * Math.PI * 44, v = $("tVal"); if (v) v.setAttribute("stroke-dashoffset", (c * (1 - timer.left / (timer.mins * 60))).toFixed(1));
    const st = $("tState"); if (st) st.textContent = timer.running ? "concentrado…" : timer.left < timer.mins * 60 ? "en pausa" : "listo";
  }
  async function finishFocus(recovered) {
    timer.running = false; ambStop(); wakeOff(); const mins = timer.mins, sid = timer.sid, task = timer.task; timer.left = mins * 60; timer.sid = ""; saveTimer();
    // a session is credited once, even if the page reloads or two timers fire at the same time
    if (sid && ls.get("foco-timer-last", "") === sid) return; if (sid) ls.set("foco-timer-last", sid);
    if (!recovered) blip("party");
    const day = timer.end ? ymd(new Date(timer.end)) : today();
    const log = { ...focusLog, [day]: (focusLog[day] || 0) + mins }; await store.setFocus(log);
    const tk = task && tasks.find((x) => x.id === task || x.id === "t_" + task); if (tk) await store.setTask({ ...tk, fmin: (tk.fmin || 0) + mins });
    if (recovered) { toast(`Tu sesión de ${mins} min terminó mientras FOCO estaba cerrada. Quedó registrada ✓`); return; }
    buzz([200, 100, 200]); confetti(innerWidth / 2, innerHeight / 2, 40);
    toast(`¡${mins} minutos de foco completados! 🎯`); if ($("tTime")) focusSheet(); else render(true);
  }
  setInterval(() => { if (timer.running && !$("tTime")) { timer.left = Math.max(0, Math.round((timer.end - Date.now()) / 1000)); if (timer.left === 0) finishFocus(); } }, 1000);
  // a session that was running when the page closed: finished → credit it once; still running → keep going
  (function resumeTimer() {
    if (!store) return setTimeout(resumeTimer, 300);
    if (!timer.running) return;
    if (timer.end <= Date.now()) finishFocus(true);
    else { toast(`Seguimos con tu sesión de foco: quedan ${fmtT(Math.round((timer.end - Date.now()) / 1000))}`); }
  })();

  // ---------- storage (Claude account sync, or this device) ----------
  function readTask(id, v) { return v && typeof v.title === "string" ? { id, title: v.title, list: v.list || null, due: v.due || null, time: v.time || null, end: /^\d\d:\d\d$/.test(v.end || "") && v.time && v.end !== v.time ? v.end : null, prio: !!v.prio || !!v.urg, urg: !!v.urg, rday: v.rday >= 1 && v.rday <= 31 ? +v.rday : null, dur: v.dur > 0 && v.dur < 1440 ? +v.dur : null, fmin: v.fmin > 0 ? +v.fmin : 0, series: typeof v.series === "string" ? v.series : "", kind: ["pago", "evento"].includes(v.kind) ? v.kind : "", rep: ["diaria", "laborables", "semanal", "mensual"].includes(v.rep) ? v.rep : "", next: v.next || null, done: !!v.done, doneAt: v.doneAt || null, created: v.created || 0, monto: typeof v.monto === "number" && v.monto > 0 ? v.monto : null, moneda: v.moneda === "USD" ? "USD" : "PEN", place: typeof v.place === "string" ? v.place : "", remind: [-1, 0, 10, 30, 60, 1440].includes(v.remind) ? v.remind : 10, status: v.status === "doing" ? "doing" : "", top: /^\d{4}-\d\d-\d\d$/.test(v.top || "") ? v.top : null, notes: v.notes || "", foto: /^[\w-]{1,80}$/.test(v.foto || "") ? v.foto : "", sub: Array.isArray(v.sub) ? v.sub.filter((s) => s && typeof s.t === "string").map((s) => ({ t: s.t, d: !!s.d })) : [] } : null; }
  function readHabit(id, v) { return v && typeof v.name === "string" ? { id, name: v.name, emoji: v.emoji || "⭐", color: v.color || "#6fe3b5", days: Array.isArray(v.days) ? v.days.filter((d) => d >= 0 && d <= 6) : [0, 1, 2, 3, 4, 5, 6], log: v.log && typeof v.log === "object" ? v.log : {}, created: v.created || "", order: v.order || 0 } : null; }
  const readLists = (v) => (v && Array.isArray(v.items) ? v.items.filter((l) => l && l.id && l.name).map((l) => ({ id: String(l.id), name: String(l.name), emoji: String(l.emoji || "📝"), color: String(l.color || "#ff8a65") })) : null);
  const readPlants = (v) => (v && Array.isArray(v.items) ? v.items.filter((x) => x && x.id && x.n && Array.isArray(x.L)).map((x) => ({ id: String(x.id), n: String(x.n).slice(0, 60), L: x.L.filter((y) => y && typeof y.t === "string").slice(0, 40).map((y) => ({ t: y.t, h: /^\d\d:\d\d$/.test(y.h || "") ? y.h : "" })) })) : []);
  const readDias = (v) => (v && Array.isArray(v.items) ? v.items.filter((x) => x && x.id && x.title && /^\d{4}-\d\d-\d\d$/.test(x.date)).map((x) => ({ id: String(x.id), title: String(x.title), date: x.date, yearly: x.yearly !== false, kind: String(x.kind || "otro") })) : []);
  const readBlocks = (v) => (v && Array.isArray(v.items) ? v.items.filter((b) => b && b.id && b.title && /^\d\d:\d\d$/.test(b.start) && /^\d\d:\d\d$/.test(b.end)).map((b) => ({ id: String(b.id), title: String(b.title), days: Array.isArray(b.days) ? b.days.map(Number).filter((d) => d >= 0 && d <= 6) : [], start: b.start, end: b.end, place: String(b.place || ""), color: String(b.color || "#8fd0ff"), skip: Array.isArray(b.skip) ? b.skip.filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)) : [], from: /^\d{4}-\d\d-\d\d$/.test(b.from || "") ? b.from : "", until: /^\d{4}-\d\d-\d\d$/.test(b.until || "") ? b.until : "" })) : []);
  const DEFAULT_LISTS = [{ id: "l-personal", name: "Personal", emoji: "🏠", color: "#ff8a65" }, { id: "l-trabajo", name: "Trabajo", emoji: "💼", color: "#8fd0ff" }, { id: "l-compras", name: "Compras", emoji: "🛒", color: "#6fe3b5" }];
  const tDoc = (x) => { const { id, ...rest } = x; return rest; };
  const SYNC_SHORT = [[/^Sincronizado/, "Al día"], [/^Solo este equipo · sinc/, "Sincronizar"], [/^Solo este equipo/, "Este equipo"], [/^Sin internet/, "Sin internet"], [/^Sin conexión/, "Sin conexión"], [/^Llave sin permiso/, "Revisa la llave"], [/^Guardando/, "Guardando…"]];
  function setSync(cls, txt) { const s = $("sync"); s.className = "sync " + cls; s.dataset.full = txt; s.title = txt; const m = SYNC_SHORT.find(([re]) => re.test(txt)); s.textContent = m ? m[1] : txt; }
  function applyAll(d) {
    lists = d.lists || DEFAULT_LISTS; tasks = d.tasks; habits = d.habits.sort((a, b) => (a.order - b.order) || String(a.created).localeCompare(String(b.created))); focusLog = d.focus || {}; moodLog = d.mood || {}; blocks = d.blocks || []; dias = d.dias || []; plants = d.plants || [];
    if (!readyT) readyT = setTimeout(() => { ready = true; }, 1500);
    render(true);
  }
  function localStore() {
    const KEY = "foco-v1";
    let d = { lists: null, tasks: [], habits: [], focus: {}, mood: {}, blocks: [], dias: [], plants: [] };
    try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s) d = { lists: readLists({ items: s.lists }), tasks: (s.tasks || []).map((t) => readTask(t.id, t)).filter(Boolean), habits: (s.habits || []).map((h) => readHabit(h.id, h)).filter(Boolean), focus: s.focus || {}, mood: s.mood || {}, blocks: readBlocks({ items: s.blocks }), dias: readDias({ items: s.dias }), plants: readPlants({ items: s.plants }) }; } catch (e) {}
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ lists, tasks, habits, focus: focusLog, mood: moodLog, blocks, dias, plants })); } catch (e) {} };
    setSync("local", "Solo este equipo");
    applyAll(d);
    return {
      async setLists(l) { lists = l; save(); render(true); },
      async setTask(x) { tasks = [...tasks.filter((t) => t.id !== x.id), x]; save(); render(true); },
      async delTask(id) { tasks = tasks.filter((t) => t.id !== id); save(); render(true); },
      async setHabit(h) { habits = [...habits.filter((x) => x.id !== h.id), h].sort((a, b) => String(a.created).localeCompare(String(b.created))); save(); render(true); },
      async delHabit(id) { habits = habits.filter((x) => x.id !== id); save(); render(true); },
      async setFocus(f) { focusLog = f; save(); render(true); },
      async setMood(m) { moodLog = m; save(); render(true); },
      async setBlocks(b) { blocks = b; save(); render(true); },
      async setDias(x) { dias = x; save(); render(true); },
      async setPlants(x) { plants = x; save(); },
      async replaceAll(docs) { const d = parseDocs(Object.entries(docs)); lists = d.lists || DEFAULT_LISTS; tasks = d.tasks; habits = d.habits; focusLog = d.focus; moodLog = d.mood; blocks = d.blocks; dias = d.dias; plants = d.plants; save(); render(true); },
    };
  }
  async function connect() {
    let db = null, user = null;
    try { if (window.claude && window.claude.use) [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]); } catch (e) {}
    if (user) { try { const me = await user.me(); userName = String((me && me.name) || "").trim().split(/\s+/)[0] || ""; } catch (e) {} }
    let id = db && user ? await user.id().catch(() => null) : null;
    const sbs = !window.claude ? getSb() : null;
    if (!db && sbs) { db = remoteDb({ bin: "sb:" + sbs.uid, sb: true }); id = "sync"; }
    else if (!db && !window.claude && getJb()) { db = remoteDb(getJb()); id = "sync"; }
    if (!db || !id) { store = localStore(); renderTabs(); if (!window.claude) setSync("local", "Solo este equipo · sincronizar"); return; }
    const col = db.collection("data/users/" + id);
    const timerT = setTimeout(() => setSync("err", "Sin conexión"), 10000);
    col.onSnapshot((snap) => {
      clearTimeout(timerT);
      const d = { lists: null, tasks: [], habits: [], focus: {}, mood: {}, blocks: [], dias: [], plants: [] };
      for (const doc of snap.docs) {
        const v = doc.data() || {};
        if (doc.id === "lists") d.lists = readLists(v);
        else if (doc.id === "focus") d.focus = v.log || {};
        else if (doc.id === "mood") d.mood = v.log || {};
        else if (doc.id === "blocks") d.blocks = readBlocks(v);
        else if (doc.id === "dias") d.dias = readDias(v);
        else if (doc.id === "plantillas") d.plants = readPlants(v);
        else if (doc.id.startsWith("t_")) { const t = readTask(doc.id, v); if (t) d.tasks.push(t); }
        else if (doc.id.startsWith("h_")) { const h = readHabit(doc.id, v); if (h) d.habits.push(h); }
      }
      setSync("on", "Sincronizado"); syncInfo.last = Date.now();
      applyAll(d);
    }, (e) => { clearTimeout(timerT); setSync("err", "Sin conexión (" + ((e && e.code) || "error") + ")"); });
    const fix = (id, p) => (id.startsWith(p) ? id : p + id);
    store = {
      async setLists(l) { lists = l; render(true); await col.doc("lists").set({ items: l }); },
      async setTask(x) { x = { ...x, id: fix(x.id, "t_") }; tasks = [...tasks.filter((t) => t.id !== x.id), x]; render(true); await col.doc(x.id).set(tDoc(x)); },
      async delTask(id) { tasks = tasks.filter((t) => t.id !== id); render(true); await col.doc(id).delete(); },
      async setHabit(h) { h = { ...h, id: fix(h.id, "h_") }; habits = [...habits.filter((x) => x.id !== h.id), h]; render(true); await col.doc(h.id).set(tDoc(h)); },
      async delHabit(id) { habits = habits.filter((x) => x.id !== id); render(true); await col.doc(id).delete(); },
      async setFocus(f) { focusLog = f; render(true); await col.doc("focus").set({ log: f }); },
      async setMood(m) { moodLog = m; render(true); await col.doc("mood").set({ log: m }); },
      async setBlocks(b) { blocks = b; render(true); await col.doc("blocks").set({ items: b }); },
      async setDias(x) { dias = x; render(true); await col.doc("dias").set({ items: x }); },
      async setPlants(x) { plants = x; await col.doc("plantillas").set({ items: x }); },
      async replaceAll(docs) {
        const now = allDocs();
        for (const k of Object.keys(now)) if (!(k in docs)) await col.doc(k).delete();
        for (const [k, v] of Object.entries(docs)) if (/^(lists|focus|mood|blocks|dias|plantillas|[th]_[\w-]+)$/.test(k) && v && typeof v === "object") await col.doc(k).set(v);
      },
    };
  }

  // ---------- wiring ----------
  $("findBtn").innerHTML = svgI("search"); $("focusBtn").innerHTML = svgI("timer");
  document.querySelector(".qa-go").innerHTML = svgI("send", 2.6);
  $("qaIn").addEventListener("input", preview);
  $("qaForm").addEventListener("submit", async (e) => { e.preventDefault(); const v = $("qaIn").value.trim(); if (!v || !store) return; $("qaIn").value = ""; preview(); await quickAdd(v); });
  $("focusBtn").addEventListener("click", focusSheet);
  (() => { const q = new URLSearchParams(location.search); if (!q.has("nota") && !q.has("titulo") && !q.has("enlace")) return;
    const v = [q.get("titulo"), q.get("nota"), q.get("enlace")].filter(Boolean).filter((x, i, A) => A.findIndex((y) => y.includes(x)) === i).join(" ").replace(/\s+/g, " ").trim().slice(0, 300);
    history.replaceState(null, "", location.pathname); if (!v) return;
    const pon = () => { if (!store) return setTimeout(pon, 200); $("qaIn").value = v; preview(); $("qaIn").focus(); toast("Revisa y toca la flecha para guardarlo.", null, 5000); }; pon(); })();
  $("moreBtn").innerHTML = svgI("menu", 2.4);
  $("moreBtn").addEventListener("click", moreSheet);
  $("installBtn").innerHTML = svgI("save", 2.2) + "<span>Instalar</span>"; $("installBtn").setAttribute("aria-label", "Instalar MANDO");
  $("installBtn").addEventListener("click", doInstall);
  $("sync").addEventListener("click", syncSheet);
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || !$("sheet").hidden) return;
    const v = { 1: "hoy", 2: "agenda", 3: "listas", 4: "avisos", 5: "habitos", 6: "fechas" }[e.key]; if (v) { e.preventDefault(); return go(v); }
    if (e.key === "f" || e.key === "F") { e.preventDefault(); focusSheet(); }
  });
  let dragId = null;
  $("main").addEventListener("dragstart", (e) => { const el = e.target.closest && e.target.closest(".task[draggable]"); if (!el) return; dragId = el.dataset.task; el.classList.add("dragging"); try { e.dataTransfer.setData("text/plain", dragId); e.dataTransfer.effectAllowed = "move"; } catch (er) {} document.body.classList.add("is-dragging"); });
  $("main").addEventListener("dragend", () => { dragId = null; document.body.classList.remove("is-dragging"); document.querySelectorAll(".dragging, .day.drop").forEach((x) => x.classList.remove("dragging", "drop")); });
  $("main").addEventListener("dragover", (e) => { const d = e.target.closest(".day"); if (!d || !dragId) return; e.preventDefault(); document.querySelectorAll(".day.drop").forEach((x) => x !== d && x.classList.remove("drop")); d.classList.add("drop"); });
  $("main").addEventListener("drop", async (e) => {
    const d = e.target.closest(".day"); if (!d || !dragId) return; e.preventDefault();
    const x = tasks.find((z) => z.id === dragId); dragId = null; document.body.classList.remove("is-dragging"); if (!x) return;
    const due = d.dataset.sel; if (due === x.due) return render(true);
    buzz(12); blip("soft"); calSel = due; await store.setTask({ ...x, due });
    toast(`“${x.title.length > 22 ? x.title.slice(0, 21) + "…" : x.title}” movida al ${parseYmd(due).getDate()} de ${MONTHS[parseYmd(due).getMonth()]}`, () => store.setTask({ ...x }));
  });
  document.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); paletteSheet(); } });
  document.addEventListener("keydown", (e) => { if (e.key === "/" && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement) && $("sheet").hidden) { e.preventDefault(); searchSheet(); } });
  document.addEventListener("keydown", (e) => { if (e.key === "n" && !e.target.closest?.("input, textarea") && $("sheet").hidden && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); $("qaIn").focus(); } });
  // swipe a task: right = done, left = tomorrow
  let sw = null, swiped = false;
  $("main").addEventListener("pointerdown", (e) => { const el = e.target.closest(".task"); if (!el || e.pointerType === "mouse") return; sw = { el, id: el.dataset.task, x: e.clientX, y: e.clientY, dx: 0, lock: null }; });
  $("main").addEventListener("pointermove", (e) => {
    if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (sw.lock == null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) sw.lock = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    if (sw.lock !== "x") return;
    sw.dx = dx; sw.el.style.transform = `translateX(${dx}px)`; sw.el.classList.toggle("sw-r", dx > 40); sw.el.classList.toggle("sw-l", dx < -40);
  });
  const swEnd = async () => {
    if (!sw) return; const { el, id, dx, lock } = sw; sw = null;
    el.style.transform = ""; el.classList.remove("sw-r", "sw-l");
    if (lock !== "x") return; swiped = true; setTimeout(() => (swiped = false), 50);
    if (dx > 80) await toggleTask(id, el); else if (dx < -80) await postpone(id);
  };
  $("main").addEventListener("pointerup", swEnd); $("main").addEventListener("pointercancel", swEnd);
  $("main").addEventListener("click", (e) => { if (swiped) { e.stopPropagation(); e.preventDefault(); } }, true);
  let rzT = null, lastW = innerWidth;
  window.addEventListener("resize", () => { clearTimeout(rzT); rzT = setTimeout(() => { if (((lastW >= 960) !== (innerWidth >= 960) || (view === "hoy" && Math.abs(lastW - innerWidth) > 60)) && $("sheet").hidden) render(true); lastW = innerWidth; }, 250); });
  $("main").addEventListener("click", (e) => { if (e.target.closest("button")) return; const sec = e.target.closest(".bento[data-pagos], .bento[data-ev], .bento[data-blk]"); if (!sec) return; if (sec.dataset.ev) return editTask(sec.dataset.ev); if (sec.dataset.blk) return blockSheet(sec.dataset.blk); });
  let cardDrag = null;
  $("main").addEventListener("dragstart", (e) => { const c = e.target.closest && e.target.closest("[data-card]"); if (!c) return; cardDrag = c.dataset.card; c.classList.add("dragging"); try { e.dataTransfer.setData("text/plain", cardDrag); } catch (er) {} });
  $("main").addEventListener("dragover", (e) => { const col = e.target.closest(".bcol"); if (!col || !cardDrag) return; e.preventDefault(); document.querySelectorAll(".bcol.drop").forEach((x) => x !== col && x.classList.remove("drop")); col.classList.add("drop"); });
  $("main").addEventListener("drop", (e) => { const col = e.target.closest(".bcol"); if (!col || !cardDrag) return; e.preventDefault(); const id = cardDrag; cardDrag = null; moveCard(id, col.dataset.col); });
  $("main").addEventListener("dragend", () => { cardDrag = null; document.querySelectorAll(".bcol.drop, .bcard.dragging").forEach((x) => x.classList.remove("drop", "dragging")); });
  // tap an empty hour on the timeline = add something there
  $("main").addEventListener("click", (e) => {
    const col = e.target.classList && e.target.classList.contains("tl-col") ? e.target : null; if (!col) return;
    const h0 = +col.dataset.h0, hp = HP(), m = Math.floor((h0 * 60 + (e.offsetY / hp) * 60) / 30) * 30;
    calSel = col.dataset.day; agSlot = null; buzz(6);
    eventSheet({ due: col.dataset.day, time: fromMin(m), end: fromMin(m + 60) });
  });
  // drag an event (mouse) to another hour or day
  let evDrag = null, evMoved = false;
  $("main").addEventListener("pointerdown", (e) => { const el = e.target.closest(".ev.tsk"); if (!el || e.pointerType !== "mouse" || e.button !== 0) return; evDrag = { el, id: el.dataset.ev, x: e.clientX, y: e.clientY, moved: false }; });
  window.addEventListener("pointermove", (e) => {
    if (!evDrag) return; const dy = e.clientY - evDrag.y, dx = e.clientX - evDrag.x;
    if (!evDrag.moved && Math.hypot(dx, dy) < 6) return; evDrag.moved = true;
    const step = HP() / 4, sdy = Math.round(dy / step) * step;
    evDrag.el.classList.add("dragging"); evDrag.el.style.transform = `translate(${dx}px, ${sdy}px)`;
    document.querySelectorAll(".tl-col.drop").forEach((c) => c.classList.remove("drop"));
    const col = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.classList && n.classList.contains("tl-col")); if (col) col.classList.add("drop");
  });
  window.addEventListener("pointerup", async (e) => {
    if (!evDrag) return; const d = evDrag; evDrag = null; if (!d.moved) return;
    evMoved = true; setTimeout(() => (evMoved = false), 80);
    const x = tasks.find((z) => z.id === d.id); document.querySelectorAll(".tl-col.drop").forEach((c) => c.classList.remove("drop"));
    if (!x) return render(true);
    const col = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.classList && n.classList.contains("tl-col"));
    const dmin = Math.round(((e.clientY - d.y) / HP()) * 4) * 15, s0 = toMin(x.time), len = x.end ? toMin(x.end) - s0 : 0;
    const ns = Math.max(0, Math.min(24 * 60 - 15, s0 + dmin)), due = col ? col.dataset.day : x.due;
    if (ns === s0 && due === x.due) return render(true);
    buzz(10); blip("soft");
    await store.setTask({ ...x, due, time: fromMin(ns), end: len ? fromMin(Math.min(24 * 60 - 1, ns + len)) : x.end });
    const moved = { ...x, due, time: fromMin(ns), end: len ? fromMin(Math.min(24 * 60 - 1, ns + len)) : x.end };
    toast(`Movida a ${nice(due).toLowerCase()} ${fromMin(ns)}${clashTxt(moved)}`, () => store.setTask({ ...x }));
  });
  // long-press (or right click) on a task = quick actions menu
  let lp = null, lpFired = false;
  $("main").addEventListener("pointerdown", (e) => {
    lpFired = false; const el = e.target.closest(".task"); if (!el || e.button > 0) return;
    const x = e.clientX, y = e.clientY; if (lp) clearTimeout(lp.t);
    lp = { x, y, t: setTimeout(() => { lp = null; lpFired = true; if (sw) { sw.el.style.transform = ""; sw = null; } openCtx(el.dataset.task, x, y); }, 480) };
  });
  $("main").addEventListener("pointermove", (e) => { if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 9) { clearTimeout(lp.t); lp = null; } });
  const lpEnd = () => { if (lp) { clearTimeout(lp.t); lp = null; } };
  $("main").addEventListener("pointerup", lpEnd); $("main").addEventListener("pointercancel", lpEnd);
  $("main").addEventListener("click", (e) => { const b = e.target.closest("[data-huec],[data-haz],[data-horas]"); if (!b) return; if (b.dataset.huec) window.parent.NIDO.hueco(); else if (b.dataset.haz) window.parent.NIDO.haz(b.dataset.haz); else { porHoras = b.dataset.horas === "1"; ls.set("foco-porhoras", porHoras ? "1" : "0"); render(true); } });
  /* Tocar una hora vacía de la franja abre un evento a esa hora. */
  $("main").addEventListener("click", (e) => { const r = e.target.closest(".ribbon[data-franja]"); if (!r || e.target.closest("button")) return; const [A, s, d] = r.dataset.franja.split("|"), b = r.getBoundingClientRect(), m = Math.max(0, Math.min(1410, Math.round((+A + (e.clientX - b.left) / b.width * s) / 30) * 30)); eventSheet({ due: d, time: fromMin(m) }); });
  $("main").addEventListener("contextmenu", (e) => { const el = e.target.closest(".task"); if (!el) return; e.preventDefault(); if (lpFired || ctxEl) return; openCtx(el.dataset.task, e.clientX, e.clientY); });
  $("main").addEventListener("click", (e) => { if (lpFired) { lpFired = false; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener("pointerdown", (e) => { if (ctxEl && !ctxEl.contains(e.target)) { closeCtx(); ctxSwallow = true; } }, true);
  document.addEventListener("click", (e) => { if (ctxSwallow) { ctxSwallow = false; if (!(ctxEl && ctxEl.contains(e.target))) { e.stopPropagation(); e.preventDefault(); } } }, true);
  $("main").addEventListener("scroll", () => { if (ctxEl && Math.abs($("main").scrollTop - (ctxEl._top || 0)) > 40) closeCtx(); }, { passive: true });
  // hero card follows the mouse a little (laptop)
  $("main").addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || reduced()) return; const h = e.target.closest(".dayhead");
    document.querySelectorAll(".dayhead[style*=perspective]").forEach((x) => { if (x !== h) x.style.transform = ""; });
    if (!h) return; const r = h.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
    h.style.transform = `perspective(800px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 7).toFixed(2)}deg)`;
  });
  $("main").addEventListener("pointerleave", () => document.querySelectorAll(".dayhead").forEach((x) => (x.style.transform = "")));
  $("scrim").addEventListener("click", closeSheet);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { if (ctxEl) return closeCtx(); closeSheet(); } });
  function go(v) { if (v === "pagos") v = "hoy"; agSlot = null; view = v; if (v !== "listas") openList = null; try { history.replaceState(null, "", "#" + v); } catch (e) {} render(); $("main").scrollTop = 0; }
  let atras = false;
  document.addEventListener("click", () => { if (atras) return; atras = true; try { history.pushState({ foco: 1 }, "", "#" + view); } catch (e) {} }, true);
  window.addEventListener("popstate", () => {
    if (!atras) return; atras = false;
    const cierra = ctxEl ? closeCtx : !$("sheet").hidden ? closeSheet : openList && view === "listas" ? () => { openList = null; render(); } : view !== "hoy" ? () => go("hoy") : null;
    if (!cierra) return history.back();
    try { history.replaceState(null, "", "#" + view); } catch (e) {} cierra();
  });
  let ultDia = today();
  setInterval(() => {
    if (!store || ctxEl || document.querySelector(".task.dragging,.task.sw-r,.task.sw-l")) return;
    if (ultDia !== today()) { if (calSel === ultDia) calSel = today(); ultDia = today(); return render(true); }
    if (view !== "hoy" || !$("sheet").hidden) return;
    for (const [id, f] of [["secAvisos", misAvisos], ["secAgenda", miAgenda]]) { const el = $(id); if (!el || el.contains(document.activeElement)) continue; const t = document.createElement("template"); t.innerHTML = f().trim(); const z = t.content.firstElementChild; if (z.innerHTML !== el.innerHTML) el.replaceWith(z); }
  }, 15000);
  window.addEventListener("hashchange", () => { const h = location.hash.slice(1); if (SEC_KEYS.includes(h) && h !== view) go(h); });
  document.addEventListener("click", async (e) => {
    const t = e.target.closest("button"); if (!t || !$("app").contains(t) || !store) return;
    const d = t.dataset;
    if (d.view) { if (!$("sheet").hidden) closeSheet(); if (d.view === "listas") openList = null; return go(d.view); }
    if (d.progress) return progressSheet();
    if (d.jump) { const el = $(d.jump === "late" ? "secLate" : "secHabits"); if (el) el.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" }); return; }
    if (d.palette) return paletteSheet();
    if (d.topsheet) return topSheet();
    if (d.gap) { const [a, b2, dd] = d.gap.split("|"); return eventSheet({ due: dd, time: a, end: b2 }); }
    if (d.sections) return sectionsSheet();
    if (d.feriados) return addFeriados();
    if (d.smart) { openList = d.smart; render(); $("main").scrollTop = 0; return; }
    if (d.boardtoggle) { ls.set("foco-board-" + d.boardtoggle, boardMode(d.boardtoggle) ? "" : "1"); return render(true); }
    if (d.move) return moveCard(d.move, d.to);
    if (d.bulk) return bulkSheet();
    if (d.dias) return diasSheet();
    if (d.newdia) return diaSheet(null);
    if (d.dia) return diaSheet(d.dia);
    if (d.pagos) return pagosSheet();
    if (d.agv) { agView = d.agv; agSlot = null; try { localStorage.setItem("foco-agview", agView); } catch (e) {} if (agView === "mes") calMonth = parseYmd(calSel); return render(); }
    if (d.agnav) { const n = +d.agnav; agSlot = null; calSel = n === 0 ? today() : ymd(addDays(parseYmd(calSel), n * (agView === "semana" ? 7 : 1))); calMonth = parseYmd(calSel); return render(); }
    if (d.dayview) { calSel = d.dayview; agView = "dia"; agSlot = null; try { localStorage.setItem("foco-agview", "dia"); } catch (e) {} if (view !== "agenda") return go("agenda"); return render(); }
    if (d.goag) { calSel = today(); agView = d.goag; return go("agenda"); }
    if (d.horario) return horarioSheet();
    if (d.ics) return exportCalendar();
    if (d.newblk) return blockSheet(null);
    if (d.blk) return blockSheet(d.blk, d.bday || null);
    if (d.newev) return eventSheet({ due: view === "agenda" ? calSel : today() });
    if (d.newpago) return pagoSheet();
    if (d.ev) { if (evMoved) { evMoved = false; return; } return editTask(d.ev); }
    if (d.pick) return pickSheet();
    if (d.mood) { const v = +d.mood, log = { ...moodLog }; if (log[today()] === v) delete log[today()]; else log[today()] = v; buzz(8); blip("tick"); return store.setMood(log); }
    if (d.more) { const m = d.more; if (m === "week") return weekSheet(); if (m === "theme") return themeSheet(); if (m === "horario") return horarioSheet(); if (m === "search") return searchSheet(); if (m === "notif") { await setReminders(!notifOn); return moreSheet(); } if (m === "progress") return progressSheet(); if (m === "backup") return backupSheet(); if (m === "sync") return syncSheet(); if (m === "install") return installEvt ? doInstall() : installSheet(); }
    if (d.toggle) return toggleTask(d.toggle, t);
    if (d.enfoca) { if (!timer.running) { timer.task = d.enfoca === "0" ? null : d.enfoca; saveTimer(); } return focusSheet(); }
    if (d.traer) { const old = atrasadas(); buzz(10); for (const x of old) await store.setTask({ ...x, due: today() }); return toast(old.length === 1 ? "La pasé a hoy" : `Pasé ${old.length} tareas a hoy`, async () => { for (const x of old) await store.setTask(x); }, 6000); }
    if (d.edit) return editTask(d.edit);
    if (d.prio) { const x = tasks.find((y) => y.id === d.prio); if (x) { buzz(6); await store.setTask({ ...x, prio: !x.prio, urg: false }); } return; }
    if (d.hab && d.day) return toggleHabit(d.hab, d.day, t);
    if (d.habdetail) return habitSheet(d.habdetail);
    if (d.newhab) return habitSheet(null);
    if (d.quickhab) { const [emoji, name] = d.quickhab.split("|"); await store.setHabit({ id: uid("h"), name, emoji, color: COLORS[(habits.length + 1) % COLORS.length], days: [0, 1, 2, 3, 4, 5, 6], log: {}, created: today() }); buzz(10); return toast(`Hábito “${name}” agregado 🌱`); }
    if (d.openlist) { if (view !== "listas") go("listas"); openList = d.openlist; render(); $("main").scrollTop = 0; return; }
    if (d.back) { openList = null; return render(); }
    if (d.newlist) return listSheet(null);
    if (d.editlist) return listSheet(d.editlist);
    if (d.showdone) { showDone[d.showdone] = !showDone[d.showdone]; return render(true); }
    if (d.cleardone) { const gone = tasks.filter((x) => x.list === d.cleardone && x.done && isTodo(x)); for (const x of gone) await store.delTask(x.id); return toast(`${gone.length} tarea${gone.length === 1 ? "" : "s"} borrada${gone.length === 1 ? "" : "s"}`); }
    if (d.focus) return focusSheet();
    if (d.cal) { const n = +d.cal; if (n === 0) { calMonth = new Date(); calSel = today(); } else calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + n, 1); return render(true); }
    if (d.sel) { calSel = d.sel; agSlot = null; return render(true); }
  });
  const h0 = location.hash.slice(1); if (SEC_KEYS.includes(h0)) view = h0;
  setInterval(() => { if (document.visibilityState === "visible" && $("sheet").hidden) render(true); }, 60000);
  render();
  connect();
})();
