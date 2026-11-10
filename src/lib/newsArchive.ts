// Archives locales des articles Actus (IndexedDB).
// Chaque article affiché est conservé sur l'appareil — texte ET images —
// pour pouvoir être reconsulté hors ligne depuis /actus/archives.
import { idbDeleteByPrefix, idbGet, idbGetStrict, idbSet, idbSetStrict } from "./animeCache";
import { API_BASE, API_HEADERS } from "./apiBase";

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

const normalizeLink = (value: unknown) => {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value)) return "";
  try {
    const parsed = new URL(value);
    parsed.hash = "";
    // Paramètres de suivi uniquement : les autres font partie de l'adresse de l'article.
    [...parsed.searchParams.keys()].filter((key) => /^utm_|^fbclid$|^gclid$/i.test(key)).forEach((key) => parsed.searchParams.delete(key));
    return parsed.toString().toLowerCase();
  } catch {
    return "";
  }
};

/**
 * Identité unique et stable d'un article : son lien d'origine, sinon son identifiant.
 * Le titre seul n'est utilisé qu'en dernier recours, pour qu'un nouvel article portant
 * un titre proche ne remplace jamais un ancien article archivé.
 */
export function archiveIdentity(item: ArchivedNews): string {
  const link = normalizeLink(item.source_path) || normalizeLink(item.url) || normalizeLink(item.link);
  if (link) return `u:${link}`;
  if (item.slug) return `s:${item.slug}`;
  if (item.id) return `i:${item.id}`;
  const title = item.title ? String(item.title).trim().toLowerCase().replace(/\s+/g, " ") : "";
  return title ? `t:${title}:${item.published_at || ""}` : "";
}

const filled = (value: unknown) =>
  value !== undefined && value !== null && !(typeof value === "string" && value.trim() === "") &&
  !(Array.isArray(value) && value.length === 0);

/**
 * Fusionne sans jamais rien perdre : chaque article reste une entrée distincte,
 * une nouvelle version du même article complète l'ancienne sans effacer ses champs,
 * et aucune limite de durée ni de nombre n'est appliquée.
 */
export function mergeArchivedNews(existing: ArchivedNews[], incoming: ArchivedNews[], now = Date.now()): ArchivedNews[] {
  const byId = new Map<string, ArchivedNews>();
  const add = (raw: ArchivedNews, archivedAt: number) => {
    if (!raw || !(raw.slug || raw.title)) return;
    // Une copie locale affichée (blob:) n'est jamais enregistrée à la place de l'adresse d'origine.
    const { __remoteImage, ...rest } = raw;
    const item: ArchivedNews = { ...rest };
    if (typeof __remoteImage === "string" && __remoteImage) item.image = __remoteImage;
    for (const [key, value] of Object.entries(item)) if (typeof value === "string" && value.startsWith("blob:")) delete item[key];
    const id = archiveIdentity(item);
    if (!id) return;
    const previous = byId.get(id);
    if (!previous) {
      byId.set(id, { ...item, __archivedAt: item.__archivedAt ?? archivedAt });
      return;
    }
    const merged: ArchivedNews = { ...previous };
    for (const [key, value] of Object.entries(item)) {
      if (key === "__archivedAt") continue;
      if (filled(value)) merged[key] = value;
    }
    merged.__archivedAt = Math.min(previous.__archivedAt ?? archivedAt, item.__archivedAt ?? archivedAt);
    byId.set(id, merged);
  };
  for (const item of existing || []) add(item, item?.__archivedAt ?? now);
  for (const item of incoming || []) add(item, now);
  return [...byId.values()].sort((a, b) => (b.__archivedAt ?? 0) - (a.__archivedAt ?? 0));
}

let persistRequested = false;
/** Demande au navigateur de ne pas effacer les archives quand l'espace se raréfie. */
function requestPersistentStorage() {
  if (persistRequested || typeof navigator === "undefined") return;
  persistRequested = true;
  void navigator.storage?.persist?.().catch(() => undefined);
}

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

function dataUrlToBlob(dataUrl: string): Blob | undefined {
  const match = /^data:([^;,]+);base64,(.+)$/i.exec(dataUrl);
  if (!match) return undefined;
  try {
    const binary = atob(match[2]);
    const buffer = new ArrayBuffer(binary.length);
    const bytes = new Uint8Array(buffer);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return new Blob([buffer], { type: match[1] });
  } catch {
    return undefined;
  }
}

async function cacheImagesThroughArchiveRelay(urls: string[]): Promise<Set<string>> {
  const saved = new Set<string>();
  if (!urls.length) return saved;

  try {
    const res = await fetch(`${API_BASE}/news/archive-images`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...API_HEADERS },
      body: JSON.stringify({ urls }),
    });
    if (!res.ok) return saved;

    const payload = await res.json();
    const images = Array.isArray(payload?.images) ? payload.images : [];
    for (const image of images) {
      if (typeof image?.url !== "string" || typeof image?.dataUrl !== "string") continue;
      const blob = dataUrlToBlob(image.dataUrl);
      if (!blob || !blob.size || blob.size > MAX_IMAGE_BYTES) continue;
      await idbSet(`${IMG_PREFIX}${image.url}`, blob);
      saved.add(image.url);
    }
  } catch {
    // Les sources restantes restent visibles via leur URL distante si elles refusent aussi le relais.
  }

  return saved;
}

async function cacheImage(url: string): Promise<boolean> {
  const key = `${IMG_PREFIX}${url}`;
  const existing = await idbGet<Blob>(key);
  if (existing) return true;
  // Les sites d'actualité refusent presque tous la lecture directe (CORS) : passer par le relais.
  const blob = await fetchBlob(`${API_BASE}/news/image-proxy?url=${encodeURIComponent(url)}`);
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

// Les écritures sont sérialisées : deux archivages simultanés ne peuvent plus
// s'écraser l'un l'autre (cause des articles des jours précédents disparus).
let writeChain: Promise<unknown> = Promise.resolve();

/** Fusionne des articles dans l'archive locale, sans doublons, et copie leurs images. */
export function archiveNewsItems(items: ArchivedNews[]): Promise<ArchivedNews[]> {
  const run = writeChain.then(() => archiveNewsItemsInner(items)).catch(async () => {
    return (await idbGet<ArchivedNews[]>(KEY)) ?? [];
  });
  writeChain = run;
  return run;
}

async function archiveNewsItemsInner(items: ArchivedNews[]): Promise<ArchivedNews[]> {
  const incoming = (items || []).filter((item) => item && (item.slug || item.title));
  // Lecture stricte : si la base est illisible, on n'écrit RIEN (sinon l'archive
  // serait remplacée par les seuls articles du jour).
  const existing = (await idbGetStrict<ArchivedNews[]>(KEY)) ?? [];
  if (!incoming.length) return existing;
  requestPersistentStorage();

  const trimmed = mergeArchivedNews(existing, incoming); // conservation sans limite de durée ni de nombre
  // Garde-fou : une écriture ne doit jamais contenir moins d'articles qu'avant.
  if (trimmed.length < mergeArchivedNews(existing, []).length) return existing;
  try {
    await idbSetStrict(KEY, trimmed);
  } catch {
    // Espace saturé : on libère les copies d'images (rechargeables) plutôt que
    // de perdre des articles, puis on réessaie une fois.
    await idbDeleteByPrefix(IMG_PREFIX);
    await idbSetStrict(KEY, trimmed);
  }

  // Copie des images en tâche de fond, avec relais pour les sources qui bloquent le navigateur.
  void (async () => {
    const urls = Array.from(new Set(incoming.flatMap(imageUrlsOf)));
    const CONCURRENCY = 6;
    const failed: string[] = [];
    for (let i = 0; i < urls.length; i += CONCURRENCY) {
      const chunk = urls.slice(i, i + CONCURRENCY);
      const results = await Promise.all(chunk.map((url) => cacheImage(url)));
      results.forEach((ok, index) => {
        if (!ok) failed.push(chunk[index]);
      });
    }

    const RELAY_BATCH_SIZE = 10;
    for (let i = 0; i < failed.length; i += RELAY_BATCH_SIZE) {
      await cacheImagesThroughArchiveRelay(failed.slice(i, i + RELAY_BATCH_SIZE));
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
