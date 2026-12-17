/* Service worker de la app de ARTURO · coge SIEMPRE lo último cuando hay conexión; sin conexión, lo último guardado */
const CACHE = "arturo-v7";  // 17-dic: versión nueva para desencallar la app instalada; el botón ↻ trae siempre lo último.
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
  // Los datos (app_datos.json) van SIEMPRE a la red y no se guardan en la caché del SW
  // (la app ya guarda la última copia aparte para abrir sin conexión). Así el botón ↻ no choca con nada guardado.
  if (e.request.url.includes("app_datos.json")) {
    e.respondWith(fetch(e.request).catch(() => caches.match("index.html")));
    return;
  }
  // La cáscara (pantalla, iconos): red primero; sin conexión, lo último guardado.
  e.respondWith(
    fetch(e.request).then(r => {
      const copia = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copia)).catch(() => {});
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html")))
  );
});
