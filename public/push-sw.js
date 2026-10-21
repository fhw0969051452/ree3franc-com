// Central 20158 : notifications + lecture hors ligne (pages et contenus préchargés, mis à jour en arrière-plan).
const VERSION = 'v1';
const SHELL = 'central-shell-' + VERSION;
const ASSETS = 'central-assets-' + VERSION;
const PAGES = 'central-pages-' + VERSION;
const DATA = 'central-data-' + VERSION;
const KEEP = [SHELL, ASSETS, PAGES, DATA];
const MAX_ENTRIES = { [PAGES]: 80, [DATA]: 120, [ASSETS]: 400 };

async function trim(name) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  const max = MAX_ENTRIES[name] || 200;
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}
async function precache(urls) {
  const cache = await caches.open(ASSETS);
  await Promise.allSettled(urls.map(async (url) => {
    if (await cache.match(url)) return;
    const res = await fetch(url, { credentials: 'same-origin' });
    if (res.ok) await cache.put(url, res);
  }));
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL);
    await Promise.allSettled(['/', '/index.html', '/manifest.json', '/offline.html'].map((u) => shell.add(u)));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  const names = await caches.keys();
  await Promise.allSettled(names.filter((n) => n.startsWith('central-') && !KEEP.includes(n)).map((n) => caches.delete(n)));
  await self.clients.claim();
})()));

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'PRECACHE' && Array.isArray(data.urls)) {
    event.waitUntil(precache(data.urls.filter((u) => typeof u === 'string' && u.startsWith('/'))));
  }
});

async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (res && res.ok) { cache.put(request, res.clone()); trim(cacheName); }
    return res;
  } catch (err) {
    const hit = (await cache.match(request)) || (await caches.match(request, { ignoreSearch: true }));
    if (hit) return hit;
    if (fallbackUrl) { const fb = await caches.match(fallbackUrl); if (fb) return fb; }
    throw err;
  }
}
async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  const refresh = fetch(request).then((res) => {
    if (res && (res.ok || res.type === 'opaque')) { cache.put(request, res.clone()); trim(cacheName); }
    return res;
  }).catch(() => null);
  return hit || (await refresh) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.headers.has('range') || /\.(mp4|webm|m3u8|mov)$/i.test(url.pathname)) return;
  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/~') || url.pathname.startsWith('/api/')) return;
    if (request.mode === 'navigate') {
      event.respondWith(networkFirst(request, PAGES, '/index.html').catch(() => caches.match('/offline.html')));
      return;
    }
    if (/\.(js|css|woff2?|png|jpe?g|webp|avif|svg|ico|gif)$/i.test(url.pathname)) {
      event.respondWith(staleWhileRevalidate(request, ASSETS));
      return;
    }
    if (/\.(json|xml)$/i.test(url.pathname)) {
      event.respondWith(networkFirst(request, DATA));
      return;
    }
    return;
  }
  if (/(^|\.)(supabase\.co|anilist\.co|ytimg\.com|tmdb\.org)$/.test(url.hostname) && !/\/(auth|functions)\//.test(url.pathname)) {
    event.respondWith(networkFirst(request, DATA));
  }
});

self.addEventListener('push', (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (_) {
    payload = { body: event.data ? event.data.text() : '' };
  }
  const title = payload.title || 'Central 20158';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: payload.body || 'Nouveau contenu disponible sur Central 20158.',
      icon: payload.icon || '/central-app-192-v28.png',
      badge: payload.badge || '/central-app-192-v28.png',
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
