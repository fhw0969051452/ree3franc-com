// Archives locales des articles Actus (IndexedDB).
// Chaque article affiché est conservé sur l'appareil pour pouvoir être
// reconsulté manuellement depuis la sous-page /actus/archives.
import { idbGet, idbSet } from "./animeCache";

const KEY = "news.archive";
const MAX_ITEMS = 3000;

export type ArchivedNews = Record<string, any> & {
  slug?: string;
  title?: string;
  __archivedAt?: number;
};

const keysOf = (item: ArchivedNews) =>
  [
    item.slug ? `s:${item.slug}` : "",
    item.title ? `t:${String(item.title).trim().toLowerCase().replace(/\s+/g, " ")}` : "",
    item.url ? `u:${String(item.url).split("?")[0].toLowerCase()}` : "",
  ].filter(Boolean);

export async function readNewsArchive(): Promise<ArchivedNews[]> {
  return (await idbGet<ArchivedNews[]>(KEY)) ?? [];
}

/** Fusionne des articles dans l'archive locale, sans doublons. */
export async function archiveNewsItems(items: ArchivedNews[]): Promise<ArchivedNews[]> {
  const incoming = (items || []).filter((item) => item && (item.slug || item.title));
  const existing = await readNewsArchive();
  if (!incoming.length) return existing;

  const seen = new Set<string>();
  const out: ArchivedNews[] = [];
  const push = (item: ArchivedNews, archivedAt: number) => {
    const keys = keysOf(item);
    if (!keys.length || keys.some((key) => seen.has(key))) return;
    keys.forEach((key) => seen.add(key));
    out.push({ ...item, __archivedAt: archivedAt });
  };

  const now = Date.now();
  for (const item of existing) push(item, item.__archivedAt ?? now);
  for (const item of incoming) push(item, now);

  out.sort((a, b) => (b.__archivedAt ?? 0) - (a.__archivedAt ?? 0));
  const trimmed = out.slice(0, MAX_ITEMS);
  await idbSet(KEY, trimmed);
  return trimmed;
}

export async function clearNewsArchive(): Promise<void> {
  await idbSet(KEY, []);
}
