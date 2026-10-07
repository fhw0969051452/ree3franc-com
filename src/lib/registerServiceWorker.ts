/** Manifest-only installability: retire old app workers without touching push workers. */
export async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.allSettled(registrations.filter((registration) => {
      const worker = registration.active ?? registration.waiting ?? registration.installing;
      if (!worker) return false;
      const path = new URL(worker.scriptURL).pathname;
      return path === "/sw.js" || path === "/service-worker.js";
    }).map((registration) => registration.unregister()));
    if (!("caches" in window)) return;
    const names = await caches.keys();
    await Promise.allSettled(names.filter((name) =>
      ["lovanet-pages", "lovanet-assets", "lovanet-images", "lovanet-data", "ree3franc-media-sw"].includes(name) ||
      name.startsWith("lovanet-runtime-") ||
      (/^workbox-(precache|runtime)/.test(name) && name.endsWith(window.location.origin + "/"))
    ).map((name) => caches.delete(name)));
  } catch { /* Cleanup must never block opening the app. */ }
}
