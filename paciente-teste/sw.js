/* Guarda a página no aparelho para abrir sem internet. Os dados do paciente NÃO passam por aqui. */
var V = "dct-C_v29";
var ARQ = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(ARQ); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V && k.indexOf("dct-") === 0; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
/* Rede primeiro (pega versão nova quando há internet); sem internet, usa o que está guardado. */
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;   // o servidor dos saves nunca passa por aqui
  e.respondWith(fetch(e.request).then(function (r) {
    var cp = r.clone(); caches.open(V).then(function (c) { c.put(e.request, cp); }); return r;
  }).catch(function () { return caches.match(e.request).then(function (m) { return m || caches.match("index.html"); }); }));
});

/* v90: avisos. O servidor manda um toque sem texto; o que aparece na tela sai do plano guardado neste aparelho. */
var BD = "diario-consultorio-teste";
function meta(modo, f) {
  return new Promise(function (ok, no) {
    var q = indexedDB.open(BD); q.onupgradeneeded = function () { q.transaction.abort(); }; q.onerror = function () { no(q.error); };
    q.onsuccess = function () { var d = q.result, t, r; try { t = d.transaction("meta", modo); r = f(t.objectStore("meta")); } catch (e) { d.close(); return no(e); } t.oncomplete = function () { d.close(); ok(r && r.result); }; t.onerror = t.onabort = function () { d.close(); no(t.error); }; };
  });
}
function le(k) { return meta("readonly", function (s) { return s.get(k); }).catch(function () { return null; }); }
function grava(k, v) { return meta("readwrite", function (s) { return s.put(v, k); }).catch(function () {}); }
function mostra(t, x, g, d) { return self.registration.showNotification(t, { body: x, tag: g, renotify: true, icon: "icon-192.png", lang: "pt-BR", data: d || {} }); }
self.addEventListener("push", function (e) {
  e.waitUntil(Promise.all([le("push-plano"), le("push-visto"), le("push-teste")]).then(function (x) {
    var ag = Date.now(), p = (x[0] && x[0].l) || [], visto = x[1] || 0, g = {}, l = p.filter(function (a) { return a.em <= ag + 3e4 && a.em > visto && a.em > ag - 75e5; }), J = [];
    l.forEach(function (a) { g[a.g] = a; });      // o atrasado e a repetição da mesma dose viram um só
    Object.keys(g).forEach(function (k) { var a = g[k]; J.push(mostra(a.t, a.x, a.g, { d: a.d, h: a.h, g: a.g })); });
    if (l.length) J.push(grava("push-visto", l[l.length - 1].em));
    if (x[2] && ag - x[2] < 12e4) { J.push(mostra("Teste do Diário", "Os avisos estão funcionando.", "teste")); J.push(grava("push-teste", null)); }
    else if (!l.length) J.push(mostra("Diário de Aplicações", "Nenhum lembrete pendente agora.", "nada"));   // o iPhone exige mostrar algo a cada toque
    return Promise.all(J);
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close(); var d = e.notification.data || {};
  e.waitUntil(grava("push-abrir", { em: Date.now(), d: d.d || "", h: d.h || "", g: d.g || "" }).then(function () { return self.clients.matchAll({ type: "window" }); }).then(function (c) {
    if (!c.length) return self.clients.openWindow("./"); c[0].postMessage("push-abrir"); return c[0].focus ? c[0].focus() : null;
  }));
});
