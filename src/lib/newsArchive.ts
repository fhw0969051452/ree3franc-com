// Archives locales des articles Actus (IndexedDB).
// Chaque article affiché est conservé sur l'appareil — texte ET images —
// pour pouvoir être reconsulté hors ligne depuis /actus/archives.
import { idbDeleteByPrefix, idbGet, idbSet } from "./animeCache";
import { API_BASE } from "./apiBase";

const KEY = "news.archive";
const IMG_PREFIX = "news.img:";
// Conservation illimitée : aucune purge automatique des archives locales.
const MAX_IMAGE_BYTES = 8_000_000;

export type ArchivedNews = Record<string, any> & {
  slug?: string;
  title?: string;
  __archivedAt?: number;
  __imageKeys?: string[];
};

const keysOf = (item: ArchivedNews) =>
  [
    item.slug ? `s:${item.slug}` : "",
    item.title ? `t:${String(item.title).trim().toLowerCase().replace(/\s+/g, " ")}` : "",
    item.url ? `u:${String(item.url).split("?")[0].toLowerCase()}` : "",
  ].filter(Boolean);

/** Toutes les URL d'images présentes dans un article (visuel + contenu HTML). */
export function imageUrlsOf(item: ArchivedNews): string[] {
  const urls: string[] = [];
  const push = (value: unknown) => {
    if (typeof value === "string" && /^https?:\/\//i.test(value)) urls.push(value);
  };
  push(item.image);
  push(item.thumbnail);
  push(item.cover);
  if (Array.isArray(item.images)) item.images.forEach(push);
  const html = [item.content, item.description, item.excerpt].filter((v) => typeof v === "string").join(" ");
  for (const match of html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) push(match[1]);
  return Array.from(new Set(urls));
}

const objectUrlCache = new Map<string, string>();

async function fetchBlob(target: string): Promise<Blob | undefined> {
  try {
    const res = await fetch(target, { mode: "cors" });
    if (!res.ok) return undefined;
    const blob = await res.blob();
    if (!blob.size || blob.size > MAX_IMAGE_BYTES) return undefined;
    if (!/^image\//i.test(blob.type) && blob.type) return undefined;
    return blob;
  } catch {
    return undefined;
  }
}

async function cacheImage(url: string): Promise<boolean> {
  const key = `${IMG_PREFIX}${url}`;
  const existing = await idbGet<Blob>(key);
  if (existing) return true;
  // Source directe, puis relais serveur pour les hôtes qui bloquent le CORS.
  const blob =
    (await fetchBlob(url)) ??
    (await fetchBlob(`${API_BASE}/news/image-proxy?url=${encodeURIComponent(url)}`));
  if (!blob) return false;
  await idbSet(key, blob);
  return true;
}

/** Récupère l'image archivée (URL locale) ou undefined. */
export async function getArchivedImage(url: string): Promise<string | undefined> {
  if (!url) return undefined;
  const cached = objectUrlCache.get(url);
  if (cached) return cached;
  const blob = await idbGet<Blob>(`${IMG_PREFIX}${url}`);
  if (!blob) return undefined;
  const objectUrl = URL.createObjectURL(blob);
  objectUrlCache.set(url, objectUrl);
  return objectUrl;
}

export async function readNewsArchive(): Promise<ArchivedNews[]> {
  const items = (await idbGet<ArchivedNews[]>(KEY)) ?? [];
  // Remplace les URL distantes par les copies locales quand elles existent.
  return Promise.all(
    items.map(async (item) => {
      if (typeof item.image !== "string" || !item.image) return item;
      const local = await getArchivedImage(item.image);
      return local ? { ...item, image: local, __remoteImage: item.image } : item;
    }),
  );
}

/** Fusionne des articles dans l'archive locale, sans doublons, et copie leurs images. */
export async function archiveNewsItems(items: ArchivedNews[]): Promise<ArchivedNews[]> {
  const incoming = (items || []).filter((item) => item && (item.slug || item.title));
  const existing = (await idbGet<ArchivedNews[]>(KEY)) ?? [];
  if (!incoming.length) return existing;

  const byKey = new Map<string, ArchivedNews>();
  const order: ArchivedNews[] = [];
  const merge = (item: ArchivedNews, archivedAt: number) => {
    const keys = keysOf(item);
    if (!keys.length) return;
    const previousKey = keys.find((key) => byKey.has(key));
    if (previousKey) {
      // Conserve la version la plus complète (le détail d'article enrichit la fiche).
      const previous = byKey.get(previousKey)!;
      const merged = { ...previous, ...item, __archivedAt: previous.__archivedAt ?? archivedAt };
      const index = order.indexOf(previous);
      if (index >= 0) order[index] = merged;
      keys.forEach((key) => byKey.set(key, merged));
      return;
    }
    const stored = { ...item, __archivedAt: item.__archivedAt ?? archivedAt };
    keys.forEach((key) => byKey.set(key, stored));
    order.push(stored);
  };

  const now = Date.now();
  for (const item of existing) merge(item, item.__archivedAt ?? now);
  for (const item of incoming) merge(item, now);

  order.sort((a, b) => (b.__archivedAt ?? 0) - (a.__archivedAt ?? 0));
  const trimmed = order; // conservation sans limite de durée ni de nombre
  await idbSet(KEY, trimmed);

  // Copie des images en tâche de fond, séquentiellement pour ménager le réseau.
  void (async () => {
    const urls = Array.from(new Set(incoming.flatMap(imageUrlsOf)));
    const CONCURRENCY = 6;
    for (let i = 0; i < urls.length; i += CONCURRENCY) {
      await Promise.all(urls.slice(i, i + CONCURRENCY).map((url) => cacheImage(url)));
    }
  })();

  return trimmed;
}

export async function clearNewsArchive(): Promise<void> {
  await idbSet(KEY, []);
  await idbDeleteByPrefix(IMG_PREFIX);
  objectUrlCache.forEach((url) => URL.revokeObjectURL(url));
  objectUrlCache.clear();
}
