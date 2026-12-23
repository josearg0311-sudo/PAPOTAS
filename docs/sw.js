// CAJA: opens without internet, keeps PDF/Excel working offline, and never leaves anyone stuck on an old version.
// Data sync (JSONBin) always goes straight to the network.
const CACHE = "caja-v74";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "icon-maskable-192.png", "icon-96.png", "apple-touch-icon.png", "favicon-48.png", "favicon-32.png", "icon.svg"];
const LIBS = ["lib/jspdf.umd.min.js", "lib/jspdf.plugin.autotable.min.js", "lib/exceljs.min.js", "lib/pdf/pdf.min.js", "lib/pdf/pdf.worker.min.js"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(SHELL);
    // the export libraries are big: a failure here must not block the install
    await Promise.all(LIBS.map((u) => c.add(u).catch(() => {})));
  }));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => /^caja-/.test(k) && k !== CACHE && k !== OCR).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// voucher reader (Tesseract, ~10 MB): cached the first time it is used, so it then works offline
const OCR = "caja-ocr-v2";   // v2: drops any copy saved by older versions (a bad one could break the reader for good)
// Android "Compartir → CAJA" from Yape, Plin or the gallery: park the images in IndexedDB ("caja-fotos" / "share")
// and open CAJA, which shows them for review. Nothing is saved as a movement until the person taps "Registrar".
function fotoDb() {
  const open = (v) => new Promise((res, rej) => { const r = v ? indexedDB.open("caja-fotos", v) : indexedDB.open("caja-fotos"); r.onupgradeneeded = () => { const d = r.result; for (const s of ["fotos", "share"]) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  return open().then((d) => { if (d.objectStoreNames.contains("fotos") && d.objectStoreNames.contains("share")) return d; const v = d.version + 1; d.close(); return open(v); });
}
async function parkShared(req) {
  try {
    const fd = await req.formData();
    const files = [...fd.getAll("vouchers"), ...fd.getAll("files"), ...fd.getAll("image")].filter((f) => f && typeof f === "object" && f.size > 0 && f.size < 40e6).slice(0, 10);   // any type: Android often sends photos as "octet-stream"; CAJA looks at the bytes
    const text = ["title", "text", "url"].map((k) => fd.get(k)).filter((v) => typeof v === "string" && v.trim()).filter((v, i, a) => a.indexOf(v) === i).join("\n").slice(0, 200000);
    if (files.length || text) {
      const d = await fotoDb();
      await new Promise((res, rej) => { const tx = d.transaction("share", "readwrite"); const st = tx.objectStore("share"); files.forEach((f, i) => st.put(f, "s" + Date.now() + "-" + i)); if (text) st.put(text, "t" + Date.now()); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
      // no message to the windows already open: the redirect below opens CAJA with ?share=1 and that one takes them
    }
  } catch (e) {}
  return Response.redirect(new URL("./?share=1", self.registration.scope).href, 303);
}
// the page asks the new version to take over right away (button "Actualizar")
self.addEventListener("message", (e) => { if (e.data === "skip-waiting") self.skipWaiting(); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method === "POST" && u.origin === location.origin && /\/share\/?$/.test(u.pathname)) { e.respondWith(parkShared(e.request)); return; }
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.includes("/lib/ocr/")) {
    e.respondWith(caches.open(OCR).then((c) => c.match(e.request).then((r) => (r && !/text\/html/.test(r.headers.get("content-type") || "") ? r : fetch(e.request).then((res) => { if (res.ok && !/text\/html/.test(res.headers.get("content-type") || "")) c.put(e.request, res.clone()); return res; })))));
    return;
  }           // JSONBin, fonts: straight to the network
  // libraries never change for a given version: cache first, instant and offline
  if (u.pathname.includes("/lib/")) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })));
    return;
  }
  // app shell: network first (always the newest version when online), cache when offline
  // with slow mobile data the saved copy is shown after 2.5 s (the download keeps going and is saved for next time)
  const net = fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; });
  const saved = () => caches.match(e.request, { ignoreSearch: e.request.mode === "navigate" }).then((r) => r || caches.match("index.html"));
  e.respondWith(new Promise((res) => {
    let done = false; const give = (r) => { if (!done && r) { done = true; res(r); } };
    const t = setTimeout(() => saved().then(give), 2500);
    net.then((r) => { clearTimeout(t); give(r); }).catch(() => { clearTimeout(t); saved().then((r) => { if (r) give(r); else net.then(give, () => give(Response.error())); }); });
  }));
});
