/* GN PORTAL DE NOTÍCIAS — service worker (app instalável / PWA)
   Fica na raiz do site (ao lado do index.html) para controlar a página inicial.
   Estratégia: rede primeiro para a página (notícias sempre atualizadas),
   cache como reserva quando estiver sem internet; arquivos do app
   (ícones, logo, capa) servidos do cache e atualizados em segundo plano. */
var CACHE = "gn-portal-v1";
var ARQUIVOS = [
  "./",
  "index.html",
  "capa-portal.jpg",
  "assets/manifest.webmanifest",
  "assets/logo-gn-portal-de-noticias.webp",
  "assets/icone-192.png",
  "assets/icone-512.png",
  "assets/icone-maskable-512.png",
  "assets/icone-180.png",
  "assets/favicon-32.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(ARQUIVOS.map(function (url) {
        return cache.add(url).catch(function () { /* um arquivo que falhar não trava a instalação */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (nomes) {
      return Promise.all(nomes.map(function (nome) {
        return nome === CACHE ? null : caches.delete(nome);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* fontes e links externos: rede normal */

  if (req.mode === "navigate") {
    /* página inicial: rede primeiro (conteúdo novo), cache se estiver offline */
    event.respondWith(
      fetch(req).then(function (res) {
        var copia = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put("./", copia); });
        return res;
      }).catch(function () {
        return caches.match("./", { ignoreSearch: true })
          .then(function (emCache) { return emCache || caches.match("index.html"); });
      })
    );
    return;
  }

  /* demais arquivos do próprio site: cache primeiro, atualiza em segundo plano */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (emCache) {
      var rede = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copia = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copia); });
        }
        return res;
      }).catch(function () { return emCache; });
      return emCache || rede;
    })
  );
});
