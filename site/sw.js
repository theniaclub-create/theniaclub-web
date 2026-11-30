/* THE NIA CLUB — service worker (app mode: fast repeat visits + offline fallback) */
var VER = 'nia-56deb510d2';
var PRE = ["/", "/sk/", "/assets/site.css?v=c7cf1533", "/assets/site.js?v=4146c955", "/assets/ask-nia.js?v=8a19a871", "/assets/favicon.svg", "/assets/apple-touch-icon.png"];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VER).then(function (c) { return c.addAll(PRE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VER; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;                 /* forms (POST) always go straight to Netlify */
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;       /* fonts etc. handled by the browser */
  if (url.pathname === '/sw.js') return;
  if (url.pathname.indexOf('/v/') === 0) return;      /* ebook videos: straight from the network (range requests) */
  if (url.pathname.indexOf('/api/') === 0 || url.pathname.indexOf('/admin/') === 0) return;   /* ASK NIA: always live */

  if (req.mode === 'navigate') {
    /* pages: always try the network first so content is fresh; fall back to the copy saved on the phone */
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) { var cp = res.clone(); caches.open(VER).then(function (c) { c.put(req, cp); }); }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        return hit || caches.match(url.pathname.indexOf('/sk/') === 0 ? '/sk/' : '/');
      });
    }));
    return;
  }

  if (url.pathname.indexOf('/assets/') === 0) {
    /* images, css, js: from the phone first (instant), network if not saved yet */
    e.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res.ok) { var cp = res.clone(); caches.open(VER).then(function (c) { c.put(req, cp); }); }
        return res;
      });
    }));
  }
});
