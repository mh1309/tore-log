/* トレログ Service Worker
   ファイルを iPhone の中に保存しておき、圏外でも開けるようにする。
   開くときは保存してあるものをすぐ出して、裏で新しい版を取ってくる
   （GitHub を更新すると、次に開いたときから新しい版になる）。 */

var CACHE = "torelog-v1";
var FILES = [
  "./",
  "index.html",
  "manifest.json",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png",
  "fonts/fonts.css",
  "fonts/oswald-latin-5.woff2",
  "fonts/oswald-latin-ext-4.woff2",
  "fonts/worksans-latin-7.woff2",
  "fonts/worksans-latin-ext-6.woff2",
  "fonts/ibmplexmono-latin-1.woff2",
  "fonts/ibmplexmono-latin-3.woff2",
  "fonts/ibmplexmono-latin-ext-0.woff2",
  "fonts/ibmplexmono-latin-ext-2.woff2"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(FILES); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    caches.open(CACHE).then(function (cache) {
      // ページを開くとき（?付きなども）は index.html として扱う
      var key = req.mode === "navigate" ? "index.html" : req;
      return cache.match(key, { ignoreSearch: true }).then(function (cached) {
        var network = fetch(req).then(function (res) {
          if (res && res.ok) cache.put(key, res.clone());
          return res;
        }).catch(function () { return cached; });
        e.waitUntil(network.catch(function () { /* ignore */ })); // 裏での更新が終わるまで待ってもらう
        return cached || network;
      });
    })
  );
});
