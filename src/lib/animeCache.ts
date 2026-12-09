// Tiny IndexedDB key/value cache for the anime catalog.
// Avoids the localStorage 5 MB ceiling so we can persist 10 000+ titles.
const DB_NAME = "lovanet.catalog";
const STORE = "kv";
const VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbGet<T>(key: string): Promise<T | undefined> {
  if (typeof indexedDB === "undefined") return undefined;
  try {
    const db = await openDb();
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return undefined;
  }
}

/**
 * Lecture stricte : lève une erreur si la base est inaccessible.
 * Permet de distinguer « vide » de « lecture impossible » avant une réécriture.
 */
export async function idbGetStrict<T>(key: string): Promise<T | undefined> {
  if (typeof indexedDB === "undefined") throw new Error("indexeddb-unavailable");
  const db = await openDb();
  return await new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

/** Écriture stricte : lève une erreur si l'enregistrement échoue (quota, etc.). */
export async function idbSetStrict<T>(key: string, value: T): Promise<void> {
  if (typeof indexedDB === "undefined") throw new Error("indexeddb-unavailable");
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* quota or private-mode — silently drop */
  }
}

/** Supprime toutes les entrées dont la clé commence par le préfixe donné. */
export async function idbDeleteByPrefix(prefix: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      const req = store.getAllKeys();
      req.onsuccess = () => {
        (req.result as IDBValidKey[])
          .filter((key) => typeof key === "string" && key.startsWith(prefix))
          .forEach((key) => store.delete(key));
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* ignore */
  }
}

/**
 * Normalize a title for cross-source deduplication:
 * lowercase, strip punctuation/whitespace, remove common season suffixes.
 */
export function normalizeTitle(s: string | undefined | null): string {
  if (!s) return "";
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents
    .replace(/\bseason\s+\d+\b/g, "")
    .replace(/\bpart\s+\d+\b/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}