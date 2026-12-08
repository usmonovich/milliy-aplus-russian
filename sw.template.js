/* Milliy A+ Russian service worker (generated at build time from sw.template.js).
 * Precaches the whole app; navigation is network-first with offline fallback.
 * User progress is stored in IndexedDB, never in this cache. */
const VERSION = '__VERSION__';
// Own prefix: Milliy A+ Primary lives on the same origin and clears its own cache prefix.
// This worker deletes only its own 'mar-russian-*' caches and never touches Primary's.
const PREFIX = 'mar-russian-';
const CACHE = PREFIX + VERSION;
const PRECACHE = "__PRECACHE__";

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html', { ignoreVary: true })),
    );
    return;
  }
  event.respondWith(
    // ignoreVary: module scripts are requested with an Origin header, and a server that
    // answers with "Vary: Origin" would otherwise make every precached file miss offline.
    caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window' }).then((cs) => (cs[0] ? cs[0].focus() : self.clients.openWindow('./'))));
});
