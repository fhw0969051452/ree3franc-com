// Notification-only worker. Older versions cached the app shell and stale assets.
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  const names = await caches.keys();
  const obsolete = names.filter((name) =>
    name.startsWith('central-') ||
    ["lovanet-pages", "lovanet-assets", "lovanet-images", "lovanet-data", "ree3franc-media-sw"].includes(name) ||
    name.startsWith("lovanet-runtime-") ||
    (/^workbox-(precache|runtime)/.test(name) && name.endsWith(self.registration.scope))
  );
  await Promise.allSettled(obsolete.map((name) => caches.delete(name)));
  await self.clients.claim();
})()));

self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));

self.addEventListener('push', (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (_) {
    payload = { body: event.data ? event.data.text() : '' };
  }
  const title = payload.title || 'Central 20158';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: payload.body || 'Nouveau contenu disponible sur Central 20158.',
      icon: payload.icon || '/central-app-192-v31.png',
      badge: payload.badge || '/central-app-192-v31.png',
      data: { url: payload.url || '/' },
      tag: payload.tag || 'lovanet-push',
      renotify: true,
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) { client.navigate(target); return client.focus(); }
      }
      return self.clients.openWindow(target);
    })
  );
});
