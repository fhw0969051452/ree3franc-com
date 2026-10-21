const LEGACY_CACHES = ["lovanet-pages", "lovanet-assets", "lovanet-images", "lovanet-data", "ree3franc-media-sw"];

const ROUTES = ["/", "/actus", "/selection", "/cinema", "/prochainement", "/moments", "/monde", "/magasin", "/contact", "/classement", "/connexion"];

/** Précharge pages, scripts et données pour la lecture hors ligne, sans action de l'utilisateur. */
async function warmOfflineCache(registration: ServiceWorkerRegistration) {
  const worker = registration.active ?? (await navigator.serviceWorker.ready).active;
  if (!worker) return;
  const urls = new Set<string>(["/offline.html", "/manifest.json", "/rss.xml"]);
  try {
    const res = await fetch("/precache-manifest.json", { cache: "no-cache" });
    if (res.ok) ((await res.json()).urls as string[]).forEach((u) => urls.add(u));
  } catch { /* manifest absent en dev */ }
  document.querySelectorAll<HTMLLinkElement | HTMLScriptElement>("link[rel=stylesheet],script[src]").forEach((el) => {
    const raw = (el as HTMLLinkElement).href || (el as HTMLScriptElement).src;
    if (raw.startsWith(location.origin)) urls.add(new URL(raw).pathname);
  });
  worker.postMessage({ type: "PRECACHE", urls: [...urls] });
  // Les routes partagent le même shell : on les met en cache page par page, en tâche de fond.
  const pages = await caches.open("central-pages-v1");
  for (const route of ROUTES) {
    try { if (!(await pages.match(route))) { const r = await fetch(route); if (r.ok) await pages.put(route, r); } } catch { /* hors ligne */ }
  }
}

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
    const registration = await navigator.serviceWorker.register("/push-sw.js", { scope: "/", updateViaCache: "none" });
    if ("caches" in window) {
      const names = await caches.keys();
      await Promise.allSettled(names.filter((name) =>
        LEGACY_CACHES.includes(name) || name.startsWith("lovanet-runtime-") ||
        (/^workbox-(precache|runtime)/.test(name) && name.endsWith(window.location.origin + "/"))
      ).map((name) => caches.delete(name)));
    }
    const warm = () => void warmOfflineCache(registration).catch(() => undefined);
    if ("requestIdleCallback" in window) (window as Window & { requestIdleCallback: (cb: () => void, o?: object) => void }).requestIdleCallback(warm, { timeout: 8000 });
    else setTimeout(warm, 4000);
  } catch { /* Cleanup must never block opening the app. */ }
}
