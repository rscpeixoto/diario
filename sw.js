/* Guarda a página no aparelho para abrir sem internet. Os dados do paciente NÃO passam por aqui. */
var V = "diario-v73";
var ARQ = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(ARQ); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V && k.indexOf("diario-v") === 0; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
/* Rede primeiro (pega versão nova quando há internet); sem internet, usa o que está guardado. */
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;   // o servidor dos saves nunca passa por aqui
  e.respondWith(fetch(e.request).then(function (r) {
    var cp = r.clone(); caches.open(V).then(function (c) { c.put(e.request, cp); }); return r;
  }).catch(function () { return caches.match(e.request).then(function (m) { return m || caches.match("index.html"); }); }));
});
