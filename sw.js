// Finapp · modo sin conexión. Con internet coge siempre lo último publicado; sin internet, la copia guardada.
const CACHE = "finapp-1.1";
const FILES = ["./", "index.html", "app.js?v=1.1", "core.js?v=1.1", "host.js?v=1.1", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "logo-f.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const net = fetch(e.request, { cache: "no-cache" }).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; });
  const cached = caches.match(e.request).then(r => r || (e.request.mode === "navigate" ? caches.match("index.html") : undefined));
  const timeout = new Promise(res => setTimeout(res, 3000));
  e.respondWith(Promise.race([net.catch(() => null), timeout.then(() => null)]).then(r => r || cached).then(r => r || net));
});
