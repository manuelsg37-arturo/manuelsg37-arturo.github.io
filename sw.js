/* Service worker de la app de ARTURO · coge SIEMPRE lo último cuando hay conexión; sin conexión, lo último guardado */
const CACHE = "arturo-v11";  // 28-dic: la PANTALLA se baja siempre fresca (cache:reload) para que las versiones nuevas entren al instante.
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
  const url = e.request.url;
  // Los datos (app_datos.json) van SIEMPRE a la red y no se guardan en la caché del SW
  // (la app ya guarda la última copia aparte para abrir sin conexión).
  if (url.includes("app_datos.json")) {
    e.respondWith(fetch(e.request).catch(() => caches.match("index.html")));
    return;
  }
  // LA PANTALLA (navegación / index.html): SIEMPRE de la red y saltándose también la caché del navegador
  // (cache:"reload"), para que una versión nueva de la app entre al instante sin quedarse pegada. Sin conexión,
  // la última guardada. ESTE era el fallo: antes el fetch del index.html se servía de la caché del navegador.
  if (e.request.mode === "navigate" || url.endsWith("/") || url.includes("index.html")) {
    e.respondWith(
      fetch(url, { cache: "reload" }).then(r => {
        const copia = r.clone();
        caches.open(CACHE).then(c => c.put("index.html", copia)).catch(() => {});
        return r;
      }).catch(() => caches.match("index.html"))
    );
    return;
  }
  // Iconos / manifest: red primero; sin conexión, lo último guardado.
  e.respondWith(
    fetch(e.request).then(r => {
      const copia = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copia)).catch(() => {});
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html")))
  );
});
