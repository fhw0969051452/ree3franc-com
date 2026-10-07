// One-release kill switch for previously installed app-shell workers.
function isWorkboxCacheForThisRegistration(name) {
  const hasWorkboxBucket = /(^|-)precache-v\d+-|(^|-)runtime-|(^|-)googleAnalytics-/.test(name);
  return (hasWorkboxBucket && name.endsWith(self.registration.scope)) ||
    ["lovanet-pages", "lovanet-assets", "lovanet-images", "lovanet-data", "ree3franc-media-sw"].includes(name) ||
    name.startsWith("lovanet-runtime-");
}
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil((async () => {
  try {
    const names = await caches.keys();
    await Promise.allSettled(names.filter(isWorkboxCacheForThisRegistration).map((name) => caches.delete(name)));
    await self.clients.claim();
    const clients = await self.clients.matchAll({ type: "window" });
    await Promise.allSettled(clients.map((client) => client.navigate(client.url)));
  } finally { await self.registration.unregister(); }
})()));
