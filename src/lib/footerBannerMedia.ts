/**
 * Médias de la bannière flottante : liste ordonnée de vidéos et d'images,
 * gérée à la main depuis le menu des images. Les fichiers importés restent
 * dans le navigateur (IndexedDB), la liste et l'ordre dans localStorage.
 */
export type BannerMediaKind = "video" | "image";
export type BannerMedia = { id: string; kind: BannerMediaKind; name: string; url?: string };
export type BannerMediaState = { items: BannerMedia[]; index: number; auto: boolean };

export const BANNER_MEDIA_EVENT = "central20158:banner-media";
export const BANNER_MEDIA_NEXT_EVENT = "central20158:banner-media-step";
const KEY = "central20158.banner-media.v1";
const DB = "central20158-banner-media";
const STORE = "files";

export const DEFAULT_BANNER_MEDIA: BannerMedia = {
  id: "default-video",
  kind: "video",
  name: "Vidéo d'origine",
  url: "/footer-banner-background.webm",
};

export const getBannerMediaState = (): BannerMediaState => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as BannerMediaState;
      if (Array.isArray(s.items)) return { items: s.items, index: Math.max(0, s.index | 0), auto: s.auto !== false };
    }
  } catch {
    // illisible : valeurs par défaut
  }
  return { items: [DEFAULT_BANNER_MEDIA], index: 0, auto: true };
};

export const setBannerMediaState = (state: BannerMediaState) => {
  const index = state.items.length ? ((state.index % state.items.length) + state.items.length) % state.items.length : 0;
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...state, index }));
  } catch {
    // stockage plein
  }
  window.dispatchEvent(new Event(BANNER_MEDIA_EVENT));
};

export const stepBannerMedia = (delta: number) => {
  const s = getBannerMediaState();
  setBannerMediaState({ ...s, index: s.index + delta });
};

const openDb = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const tx = async <T,>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) => {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const r = fn(db.transaction(STORE, mode).objectStore(STORE));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
};

export const addBannerFile = async (file: File) => {
  const id = `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  await tx("readwrite", (s) => s.put(file, id));
  const s = getBannerMediaState();
  setBannerMediaState({ ...s, items: [...s.items, { id, kind: file.type.startsWith("video") ? "video" : "image", name: file.name }] });
};

export const removeBannerMedia = async (id: string) => {
  const s = getBannerMediaState();
  setBannerMediaState({ ...s, items: s.items.filter((m) => m.id !== id) });
  if (id.startsWith("file-")) await tx("readwrite", (st) => st.delete(id)).catch(() => undefined);
};

const urlCache = new Map<string, string>();
export const resolveBannerMediaUrl = async (m: BannerMedia): Promise<string | undefined> => {
  if (m.url) return m.url;
  if (urlCache.has(m.id)) return urlCache.get(m.id);
  const blob = await tx<Blob | undefined>("readonly", (s) => s.get(m.id) as IDBRequest<Blob | undefined>).catch(() => undefined);
  if (!blob) return undefined;
  const url = URL.createObjectURL(blob);
  urlCache.set(m.id, url);
  return url;
};
