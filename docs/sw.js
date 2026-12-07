// CAJA: opens without internet, keeps PDF/Excel working offline, and never leaves anyone stuck on an old version.
// Data sync (JSONBin) always goes straight to the network.
const CACHE = "caja-v22";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "icon-maskable-192.png", "icon-96.png", "apple-touch-icon.png", "favicon-48.png", "favicon-32.png", "icon.svg"];
const LIBS = ["lib/jspdf.umd.min.js", "lib/jspdf.plugin.autotable.min.js", "lib/exceljs.min.js"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(SHELL);
    // the export libraries are big: a failure here must not block the install
    await Promise.all(LIBS.map((u) => c.add(u).catch(() => {})));
  }));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// the page asks the new version to take over right away (button "Actualizar")
self.addEventListener("message", (e) => { if (e.data === "skip-waiting") self.skipWaiting(); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;           // JSONBin, fonts: straight to the network
  // libraries never change for a given version: cache first, instant and offline
  if (u.pathname.includes("/lib/")) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })));
    return;
  }
  // app shell: network first (always the newest version when online), cache when offline
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request).then((r) => r || caches.match("index.html"))));
});
