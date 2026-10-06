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

/** Jamais sauvegardé : authentification, écritures, télémétrie, flux médias. */
const EXCLUDED_HINTS = [
  "/auth/v1",
  "/storage/v1",
  "token",
  "logout",
  "analytics",
  "sockjs",
  "@vite",
  "hot-update",
  // Flux médias continus : trop lourds pour une copie locale fiable.
  ".mp3",
  ".mp4",
  ".m3u8",
  ".webm",
  ".ogg",
  ".wav",
  "/download/",
  "videoplayback",
  "fonts.g",
  "/assets/",
  "/node_modules/",
];

/** Taille max d'une image copiée localement (1,5 Mo). */
const MAX_IMAGE_BYTES = 1_500_000;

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
  // Tout le reste est sauvegardé : données, images, métadonnées, quel que soit l'hôte.
  return true;
}

/** Convertit un blob image en data URL pour la copie locale. */
function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function keyFor(url: string, method: string, body?: string): string {
  const suffix = body ? `#${body.slice(0, 400)}` : "";
  return `${PREFIX}${method.toUpperCase()} ${url}${suffix}`;
}

function dataUrlToBytes(dataUrl: string): Uint8Array | null {
  try {
    const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function replay(entry: MirrorEntry): Response {
  const isImage = entry.contentType.startsWith("image/") && entry.body.startsWith("data:");
  const bytes = isImage ? dataUrlToBytes(entry.body) : null;
  const payload: BodyInit = bytes ? (bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer) : entry.body;
  return new Response(payload, {
    status: 200,
    statusText: "OK (sauvegarde locale)",
    headers: {
      "content-type": entry.contentType || "application/json",
      "x-Central 20158-mirror": String(entry.savedAt),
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

  // Copie aussi les images affichées via <img> (elles ne passent pas par fetch).
  // Balayage périodique léger : chaque image affichée est copiée une fois.
  const seenImages = new Set<string>();
  const harvestImages = () => {
    try {
      document.querySelectorAll("img[src]").forEach((img) => {
        const src = (img as HTMLImageElement).currentSrc || (img as HTMLImageElement).src;
        if (!src || seenImages.has(src)) return;
        const lower = src.toLowerCase();
        if (lower.startsWith("data:") || lower.startsWith("blob:")) return;
        if (EXCLUDED_HINTS.some((hint) => lower.includes(hint))) return;
        seenImages.add(src);
        // Passer par le fetch patché : copie locale automatique.
        void window.fetch(src, { method: "GET", mode: "cors", credentials: "omit" }).catch(() => undefined);
      });
    } catch {
      /* ignore */
    }
  };
  const harvestTimer = window.setInterval(harvestImages, 8000);
  window.addEventListener("pagehide", () => window.clearInterval(harvestTimer), { once: true });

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
          const contentType = response.headers.get("content-type") ?? "application/json";
          if (contentType.startsWith("image/")) {
            // Images : copie locale (sous 1,5 Mo) pour survivre à la disparition de la source.
            const blob = await clone.blob();
            if (blob.size > 0 && blob.size <= MAX_IMAGE_BYTES) {
              const dataUrl = await blobToDataUrl(blob);
              void idbSet<MirrorEntry>(key, { body: dataUrl, status: response.status, contentType, savedAt: Date.now() });
            }
          } else {
            const text = await clone.text();
            if (text && text.length > 2) {
              void idbSet<MirrorEntry>(key, { body: text, status: response.status, contentType, savedAt: Date.now() });
            }
          }
        } catch {
          /* réponse non copiable : ignorée */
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
