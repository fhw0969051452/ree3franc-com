// Sauvegarde locale ("miroir") de toutes les données du site.
//
// Chaque réponse utile récupérée depuis une source (API interne, AniList,
// Jikan, Kitsu, TVMaze, Cinemeta, iTunes, flux d'actualités, musique…) est
// copiée dans IndexedDB. Si la source ne répond plus (panne, blocage, hors
// ligne, contenu retiré), la dernière copie connue est renvoyée à la place :
// les pages continuent d'afficher leurs données.
//
// Aucune limite de durée ni de nombre : rien n'est supprimé automatiquement.
import { idbGet, idbSet } from "./animeCache";

const PREFIX = "mirror:v1:";

/** Hôtes/segments dont les réponses sont sauvegardées localement. */
const MIRRORED_HINTS = [
  "/functions/v1/api",
  "/api/",
  "anilist.co",
  "jikan.moe",
  "kitsu.io",
  "tvmaze.com",
  "strem.io",
  "itunes.apple.com",
  "archive.org",
  "googleapis.com/youtube",
  "rss",
  "feed",
  "news",
  "catalog",
  "trailer",
  "music",
  "audio",
];

/** Jamais sauvegardé : authentification, écritures, télémétrie. */
const EXCLUDED_HINTS = ["/auth/v1", "/storage/v1", "token", "logout", "analytics", "sockjs", "@vite", "hot-update"];

type MirrorEntry = {
  body: string;
  status: number;
  contentType: string;
  savedAt: number;
};

function shouldMirror(url: string, method: string): boolean {
  if (method.toUpperCase() !== "GET" && method.toUpperCase() !== "POST") return false;
  const lower = url.toLowerCase();
  if (EXCLUDED_HINTS.some((hint) => lower.includes(hint))) return false;
  return MIRRORED_HINTS.some((hint) => lower.includes(hint));
}

function keyFor(url: string, method: string, body?: string): string {
  const suffix = body ? `#${body.slice(0, 400)}` : "";
  return `${PREFIX}${method.toUpperCase()} ${url}${suffix}`;
}

function replay(entry: MirrorEntry): Response {
  return new Response(entry.body, {
    status: 200,
    statusText: "OK (sauvegarde locale)",
    headers: {
      "content-type": entry.contentType || "application/json",
      "x-ree3franc-mirror": String(entry.savedAt),
    },
  });
}

let installed = false;

/** Active la sauvegarde locale et le repli automatique sur celle-ci. */
export function installSiteMirror(): void {
  if (installed || typeof window === "undefined" || typeof window.fetch !== "function") return;
  installed = true;

  // Demande un stockage persistant : le navigateur ne purgera pas les données.
  try {
    navigator.storage?.persist?.().catch(() => undefined);
  } catch {
    /* ignore */
  }

  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    let url = "";
    let method = "GET";
    let bodyKey: string | undefined;
    try {
      if (typeof input === "string") url = input;
      else if (input instanceof URL) url = input.toString();
      else url = (input as Request).url;
      method = (init?.method ?? (input as Request)?.method ?? "GET") as string;
      if (typeof init?.body === "string") bodyKey = init.body;
    } catch {
      return originalFetch(input as RequestInfo, init);
    }

    if (!url || !shouldMirror(url, method)) return originalFetch(input as RequestInfo, init);

    const key = keyFor(url, method, bodyKey);

    try {
      const response = await originalFetch(input as RequestInfo, init);
      if (response.ok) {
        try {
          const clone = response.clone();
          const text = await clone.text();
          if (text && text.length > 2) {
            void idbSet<MirrorEntry>(key, {
              body: text,
              status: response.status,
              contentType: response.headers.get("content-type") ?? "application/json",
              savedAt: Date.now(),
            });
          }
        } catch {
          /* réponse non textuelle : ignorée */
        }
        return response;
      }
      const saved = await idbGet<MirrorEntry>(key);
      if (saved) return replay(saved);
      return response;
    } catch (error) {
      const saved = await idbGet<MirrorEntry>(key);
      if (saved) return replay(saved);
      throw error;
    }
  };
}

/** Nombre d'entrées sauvegardées et date de la plus récente (usage interne). */
export async function siteMirrorStatus(): Promise<{ entries: number; lastSavedAt: number | null }> {
  if (typeof indexedDB === "undefined") return { entries: 0, lastSavedAt: null };
  try {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open("lovanet.catalog", 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return await new Promise((resolve) => {
      const tx = db.transaction("kv", "readonly");
      const req = tx.objectStore("kv").getAllKeys();
      req.onsuccess = () => {
        const keys = (req.result as IDBValidKey[]).filter(
          (k) => typeof k === "string" && (k as string).startsWith(PREFIX),
        );
        resolve({ entries: keys.length, lastSavedAt: keys.length ? Date.now() : null });
      };
      req.onerror = () => resolve({ entries: 0, lastSavedAt: null });
    });
  } catch {
    return { entries: 0, lastSavedAt: null };
  }
}
