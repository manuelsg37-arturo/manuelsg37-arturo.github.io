/* Service worker de la app de ARTURO · coge SIEMPRE lo último cuando hay conexión; sin conexión, lo último guardado */
const CACHE = "arturo-v6";  // 6-dic: la pantalla se actualiza sola (red primero). Fin del "no se actualiza" en el iPhone.
const SHELL = ["index.html", "manifest.json", "icono-192.png", "icono-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()).catch(() => {}));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // RED PRIMERO para todo (datos y pantalla): la app siempre enseña lo último cuando hay conexión.
  // Si no hay conexión, se sirve lo último guardado (y para la navegación, el index guardado).
  e.respondWith(
    fetch(e.request).then(r => {
      const copia = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copia)).catch(() => {});
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html")))
  );
});
