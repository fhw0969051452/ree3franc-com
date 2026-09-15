// Magasin local persistant du catalogue (IndexedDB).
// Les titres importés depuis les sources (AniList, Jikan, Kitsu, catalogue
// Cinéma) sont fusionnés ici : rien n'est perdu d'une session à l'autre et les
// nouveautés sont remontées en tête pour Sélection et Cinéma.
import { idbGet, idbSet, normalizeTitle } from "./animeCache";

export type StoredMeta = { __importedAt?: number; __isNew?: boolean };

export type MergeResult<T> = {
  all: (T & StoredMeta)[];
  fresh: (T & StoredMeta)[];
};

/** Durée pendant laquelle un titre importé reste marqué « nouveau ». */
const NEW_WINDOW_MS = 14 * 24 * 60 * 60_000;

export async function mergeCatalogStore<T extends { id: number }>(
  key: string,
  incoming: T[],
  getTitle: (item: T) => string | undefined | null,
): Promise<MergeResult<T>> {
  const now = Date.now();
  const existing = (await idbGet<(T & StoredMeta)[]>(key)) ?? [];

  const byId = new Map<number, T & StoredMeta>();
  const byTitle = new Map<string, number>();
  for (const item of existing) {
    if (!item || typeof item.id !== "number") continue;
    byId.set(item.id, item);
    const titleKey = normalizeTitle(getTitle(item));
    if (titleKey && !byTitle.has(titleKey)) byTitle.set(titleKey, item.id);
  }

  const freshIds: number[] = [];
  for (const item of incoming) {
    if (!item || typeof item.id !== "number") continue;
    const titleKey = normalizeTitle(getTitle(item));
    const knownId = byId.has(item.id) ? item.id : titleKey ? byTitle.get(titleKey) : undefined;
    if (knownId !== undefined) {
      const previous = byId.get(knownId)!;
      byId.set(knownId, {
        ...previous,
        ...item,
        id: knownId,
        __importedAt: previous.__importedAt ?? now,
      });
      continue;
    }
    byId.set(item.id, { ...item, __importedAt: now });
    if (titleKey) byTitle.set(titleKey, item.id);
    freshIds.push(item.id);
  }

  const all = Array.from(byId.values()).map((item) => ({
    ...item,
    __isNew: now - (item.__importedAt ?? 0) < NEW_WINDOW_MS,
  }));

  // Les imports les plus récents passent devant.
  all.sort((a, b) => (b.__importedAt ?? 0) - (a.__importedAt ?? 0));

  await idbSet(key, all);
  const freshSet = new Set(freshIds);
  return { all, fresh: all.filter((item) => freshSet.has(item.id)) };
}

export async function readCatalogStore<T>(key: string): Promise<(T & StoredMeta)[]> {
  return (await idbGet<(T & StoredMeta)[]>(key)) ?? [];
}
