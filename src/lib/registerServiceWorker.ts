const LEGACY_CACHES = ["lovanet-pages", "lovanet-assets", "lovanet-images", "lovanet-data", "ree3franc-media-sw"];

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
    await navigator.serviceWorker.register("/push-sw.js", { scope: "/", updateViaCache: "none" });
    if ("caches" in window) {
      const names = await caches.keys();
      await Promise.allSettled(names.filter((name) =>
        LEGACY_CACHES.includes(name) || name.startsWith("central-") || name.startsWith("lovanet-runtime-") ||
        (/^workbox-(precache|runtime)/.test(name) && name.endsWith(window.location.origin + "/"))
      ).map((name) => caches.delete(name)));
    }
  } catch (error) {
    console.error("[service-worker] Registration or cache cleanup failed", error);
  }
}
