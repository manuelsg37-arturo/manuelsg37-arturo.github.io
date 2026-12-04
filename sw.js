/* Service worker de la app de ARTURO · funciona sin conexión con lo último guardado */
const CACHE = "arturo-v2";  // 4-dic: subida de versión para que la app instalada recoja la nueva pantalla (Resultados)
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
  const u = new URL(e.request.url);
  // Los datos: red primero (así "Actualizar" trae lo nuevo); si no hay conexión, lo último guardado.
  if (u.pathname.endsWith("app_datos.json")) {
    e.respondWith(
      fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put("app_datos.json", cp)); return r; })
                      .catch(() => caches.match("app_datos.json"))
    );
    return;
  }
  // El resto (la app): caché primero, para que abra al instante y sin conexión.
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
