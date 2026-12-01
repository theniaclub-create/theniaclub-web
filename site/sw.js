/* THE NIA CLUB — service worker (app mode: fast repeat visits + offline fallback) */
var VER = 'nia-nutrition-3';
var PRE = ["/", "/sk/", "/assets/site.css?v=20d2960f", "/assets/site.js?v=e485c0fd", "/assets/ask-nia.js?v=3f41ee2b", "/assets/favicon.svg", "/assets/apple-touch-icon.png"];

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

/* THE CHRISTMAS CLUB — daily reminder (the push carries no data; the text comes from the site) */
self.addEventListener('push', function (e) {
  var sk = /^(sk|cs)/i.test((self.navigator && self.navigator.language) || '');
  e.waitUntil(fetch('/api/xmas?sw=1', { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return {}; }).then(function (j) {
    var n = j && j.n;
    var body = n ? (sk ? 'Darček č. ' + n + ' je pripravený' + (j.sk ? ': ' + j.sk : '') + ' 🎁' : 'Gift no. ' + n + ' is ready' + (j.en ? ': ' + j.en : '') + ' 🎁')
                 : (sk ? 'Nový darček ťa čaká. 🎁' : 'A new gift is waiting. 🎁');
    return self.registration.showNotification('The Christmas Club', {
      body: body, icon: '/assets/icon-192.png', badge: '/assets/icon-192.png', tag: 'xmas-' + (n || 0),
      data: { url: sk ? '/sk/christmas/' : '/christmas/' }
    });
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || '/christmas/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { if (list[i].url.indexOf(url) >= 0 && 'focus' in list[i]) return list[i].focus(); }
    return self.clients.openWindow(url);
  }));
});
