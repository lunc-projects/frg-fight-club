/* Scan This Item offline shell — caches this page (and its logo) so the
   app opens with no internet. Product data offline comes from the
   Premium offline pack stored on the device by the page itself;
   this worker only handles the page shell. Network-first so updates
   land immediately when online; cache is the offline fallback.
   Password reset Pass 2 item 8A: the reset routes are NEVER
   intercepted or cached (the worker must not serve or store a
   page whose whole purpose is a one-time secret link), and a
   response carrying Cache-Control: no-store is never written
   to Cache Storage. The cache name bumped to v2 so existing
   clients pick up the corrected worker cleanly. */
var CACHE = "sf-shell-v2";
self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(["./", "logo.webp"]); })
      .then(function () { return self.skipWaiting(); })
  );
});
self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf("/safe-check/") !== 0) return;
  if (url.pathname === "/safe-check/reset" || url.pathname.indexOf("/safe-check/reset/") === 0) return;
  e.respondWith(
    fetch(e.request).then(function (r) {
      var cc = (r && r.headers && r.headers.get("cache-control")) || "";
      if (r && r.ok && cc.toLowerCase().indexOf("no-store") === -1) {
        var copy = r.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      }
      return r;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true });
    })
  );
});
