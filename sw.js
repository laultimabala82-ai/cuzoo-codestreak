/* CodeQuest · Service worker — red primero, caché como respaldo */
const CACHE = 'codequest-v7-b392665f';
const ASSETS = ['./', './index.html', './manifest.json', './icon.svg', './icon-maskable.svg'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Recordatorios del hábito: sin servidor push, solo avisos locales (mensaje desde la app).
self.addEventListener('message', event => {
  const d = event.data;
  if (!d || d.type !== 'cq-notify') return;
  event.waitUntil(self.registration.showNotification(String(d.title || 'CodeQuest').slice(0, 60), {
    body: String(d.body || '').slice(0, 140), tag: 'cq-habit', icon: 'icon.svg'
  }).catch(() => {}));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) { if ('focus' in c) return c.focus(); }
      return self.clients.openWindow ? self.clients.openWindow('./') : undefined;
    })
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    // Navegaciones: red primero, y si no hay conexión, la app desde caché.
    event.respondWith(
      fetch(req)
        .then(res => {
          // Solo la propia app (raíz o index.html) y solo respuestas buenas: nunca un 404/5xx ni una redirección.
          const root = new URL('./', self.registration.scope).pathname;
          const isApp = url.pathname === root || url.pathname === root + 'index.html';
          if (isApp && res.ok && res.type === 'basic' && !res.redirected) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put('./index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(cached => {
      const network = fetch(req).then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
