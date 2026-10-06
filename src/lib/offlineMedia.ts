// Copie locale des médias (musiques, vidéos) pour la lecture hors ligne.
//
// Les fichiers déjà écoutés ou affichés sont stockés dans le Cache Storage du
// navigateur. Sans connexion, la copie locale est rejouée à la place de la
// source : la musique et les vidéos continuent de fonctionner.

const CACHE_NAME = "Central 20158-media-v1";
/** Taille max d'un média copié localement (60 Mo). */
const MAX_MEDIA_BYTES = 60 * 1024 * 1024;

const inFlight = new Map<string, Promise<void>>();
const objectUrls = new Map<string, string>();

function supported(): boolean {
  return typeof caches !== "undefined" && typeof window !== "undefined";
}

export function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

async function openCache(): Promise<Cache | null> {
  if (!supported()) return null;
  try {
    return await caches.open(CACHE_NAME);
  } catch {
    return null;
  }
}

/** Télécharge et conserve un média sur l'appareil (sans bloquer l'interface). */
export async function cacheMedia(url: string): Promise<void> {
  if (!url || /^(blob:|data:)/i.test(url)) return;
  if (inFlight.has(url)) return inFlight.get(url);
  const task = (async () => {
    const cache = await openCache();
    if (!cache) return;
    try {
      const existing = await cache.match(url);
      if (existing) return;
      const res = await fetch(url, { mode: "cors", credentials: "omit" });
      if (!res.ok) return;
      const length = Number(res.headers.get("content-length") ?? 0);
      if (length && length > MAX_MEDIA_BYTES) return;
      const blob = await res.blob();
      if (!blob.size || blob.size > MAX_MEDIA_BYTES) return;
      await cache.put(url, new Response(blob, { headers: { "content-type": blob.type || "audio/mpeg" } }));
    } catch {
      /* média non copiable (source bloquée, espace insuffisant) */
    } finally {
      inFlight.delete(url);
    }
  })();
  inFlight.set(url, task);
  return task;
}

/** Adresse de lecture à utiliser : la copie locale si elle existe ou si le réseau est absent. */
export async function resolveMediaUrl(url: string): Promise<string> {
  if (!url || /^(blob:|data:)/i.test(url)) return url;
  const known = objectUrls.get(url);
  if (known) return known;
  const cache = await openCache();
  if (cache) {
    try {
      const hit = await cache.match(url);
      if (hit) {
        const blob = await hit.blob();
        const objectUrl = URL.createObjectURL(blob);
        objectUrls.set(url, objectUrl);
        return objectUrl;
      }
    } catch {
      /* ignore */
    }
  }
  if (!isOffline()) void cacheMedia(url);
  return url;
}

/** Prépare plusieurs médias pour l'écoute hors ligne, l'un après l'autre. */
export async function prefetchMedia(urls: string[], max = 8): Promise<void> {
  if (isOffline()) return;
  let done = 0;
  for (const url of urls) {
    if (done >= max) break;
    await cacheMedia(url);
    done += 1;
  }
}

/** Nombre de médias conservés localement (usage interne). */
export async function offlineMediaCount(): Promise<number> {
  const cache = await openCache();
  if (!cache) return 0;
  try {
    return (await cache.keys()).length;
  } catch {
    return 0;
  }
}
