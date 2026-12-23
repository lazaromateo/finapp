// Finapp · funciona sin internet. Toda la app se guarda en el móvil y se abre siempre desde aquí.
// Cuando hay conexión, el móvil comprueba si hay una versión nueva; si la hay, la descarga entera y la cambia de golpe.
const V = "1.23.1";
const CACHE = "finapp-" + V;
const SHELL = ["./", "index.html", "app.js", "core.js", "host.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "logo-f.png"];
self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => Promise.all(SHELL.map(u =>
    fetch(u, { cache: "reload" }).then(r => {
      if (!r.ok) throw new Error(u + " " + r.status);
      return c.put(u, r.redirected ? new Response(r.body, { status: 200, headers: r.headers }) : r);
    })
  ))).then(() => self.skipWaiting())
));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.indexOf("finapp-") === 0 && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(caches.open(CACHE).then(c => c.match("index.html")).then(r => r || fetch(req)).catch(() => caches.match("index.html", { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(res => {
    if (res.ok && !/sw\.js$/.test(url.pathname)) c.put(req, res.clone());
    return res;
  }))));
});
