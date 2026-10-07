/**
 * Médias de la bannière flottante, partagés avec tous les visiteurs :
 * la liste est stockée sur le serveur (table site_appearance, ligne "banner_media")
 * et les fichiers dans le stockage "banner-media". Seuls les administrateurs modifient.
 * La position de lecture reste propre à chaque visiteur.
 */
import { supabase } from "@/integrations/supabase/client";
import { API_BASE, API_HEADERS } from "@/lib/apiBase";

export type BannerMediaKind = "video" | "image";
export type BannerMedia = { id: string; kind: BannerMediaKind; name: string; url?: string; path?: string };
export type BannerMediaState = { items: BannerMedia[]; index: number; auto: boolean };

export const BANNER_MEDIA_EVENT = "central20158:banner-media";
const CACHE_KEY = "central20158.banner-media.shared.v2";
const INDEX_KEY = "central20158.banner-media.index.v2";
const BUCKET = "banner-media";
const ROW = "banner_media";

export const DEFAULT_BANNER_MEDIA: BannerMedia = {
  id: "default-video",
  kind: "video",
  name: "Vidéo d'origine",
  url: "/footer-banner-background.webm",
};

type Shared = { items: BannerMedia[]; auto: boolean };
const fallback: Shared = { items: [DEFAULT_BANNER_MEDIA], auto: true };

let shared: Shared = (() => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) return JSON.parse(raw) as Shared;
  } catch { /* ignore */ }
  return fallback;
})();
let index = (() => { try { return Number(localStorage.getItem(INDEX_KEY)) || 0; } catch { return 0; } })();

const emit = () => window.dispatchEvent(new Event(BANNER_MEDIA_EVENT));
const norm = (i: number) => (shared.items.length ? ((i % shared.items.length) + shared.items.length) % shared.items.length : 0);

export const getBannerMediaState = (): BannerMediaState => ({ items: shared.items, auto: shared.auto, index: norm(index) });

const applyShared = (next: Shared) => {
  shared = next;
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  emit();
};

let loaded = false;
export const loadBannerMedia = async () => {
  if (loaded) return;
  loaded = true;
  const { data } = await supabase.from("site_appearance").select("value").eq("id", ROW).maybeSingle();
  if (data?.value && Array.isArray((data.value as Shared).items)) applyShared(data.value as Shared);
};

/** Enregistre sur le serveur (administrateur requis). Renvoie un message d'erreur éventuel. */
const saveShared = async (next: Shared): Promise<string | null> => {
  const { error } = await supabase.from("site_appearance").upsert({ id: ROW, value: next as never, updated_at: new Date().toISOString() });
  if (error) return "Enregistrement refusé : connectez-vous avec un compte administrateur.";
  applyShared(next);
  return null;
};

export const setBannerMediaShared = (next: Partial<Shared>) => saveShared({ ...shared, ...next });

export const setBannerMediaIndex = (i: number) => {
  index = norm(i);
  try { localStorage.setItem(INDEX_KEY, String(index)); } catch { /* ignore */ }
  emit();
};
export const stepBannerMedia = (delta: number) => setBannerMediaIndex(index + delta);

export const addBannerFile = async (file: File): Promise<string | null> => {
  const ext = file.name.split(".").pop() || "bin";
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (error) return "Envoi refusé : connectez-vous avec un compte administrateur.";
  return saveShared({ ...shared, items: [...shared.items, { id: path, path, kind: file.type.startsWith("video") ? "video" : "image", name: file.name }] });
};

export const removeBannerMedia = async (id: string): Promise<string | null> => {
  const item = shared.items.find((m) => m.id === id);
  const err = await saveShared({ ...shared, items: shared.items.filter((m) => m.id !== id) });
  if (!err && item?.path) await supabase.storage.from(BUCKET).remove([item.path]);
  return err;
};

const urlCache = new Map<string, string>();
/**
 * Lien temporaire vers un fichier de la bannière. Le fichier reste privé :
 * le serveur ne délivre un lien que pour un média réellement publié.
 */
export const resolveBannerMediaUrl = async (m: BannerMedia): Promise<string | undefined> => {
  if (m.url) return m.url;
  if (!m.path) return undefined;
  if (urlCache.has(m.path)) return urlCache.get(m.path);
  try {
    const res = await fetch(`${API_BASE}/banner-media/url`, {
      method: "POST",
      headers: { ...API_HEADERS, "Content-Type": "application/json" },
      body: JSON.stringify({ path: m.path }),
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as { url?: unknown };
    const signed = typeof data?.url === "string" ? data.url : undefined;
    if (signed) urlCache.set(m.path, signed);
    return signed;
  } catch {
    return undefined;
  }
};
