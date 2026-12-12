/**
 * Médias de la bannière flottante, partagés avec tous les visiteurs :
 * la liste est stockée sur le serveur (table site_appearance, ligne "banner_media")
 * et les fichiers dans le stockage "banner-media". Seuls les administrateurs modifient.
 * La position de lecture reste propre à chaque visiteur.
 */
import { supabase } from "@/integrations/supabase/client";
import { API_BASE, API_HEADERS } from "@/lib/apiBase";
import { importedBackgroundVideos } from "@/lib/importedBackgroundVideos";
import { additionalFloatingVideos } from "@/lib/additionalFloatingVideos";
import { MIX_BANNER } from "@/lib/mixedVideos";
import { DRIVE_MIX_VIDEOS } from "@/lib/driveMixVideos";
import playerArtwork from "@/assets/player/wolves-glass-player.jpg.asset.json";
import lionClip from "@/assets/player/lion-samourai-marche.mp4.asset.json";
import heroineClip from "@/assets/player/heroine-ville-energie.mp4.asset.json";
import squirrelClip from "@/assets/player/ecureuil-ville-neon.mp4.asset.json";
import decClip2 from "@/assets/player/player-clip-dec-2.mp4.asset.json";
import decClip3 from "@/assets/player/player-clip-dec-3.mp4.asset.json";
import decClip4 from "@/assets/player/player-clip-dec-4.mp4.asset.json";
import decClip5 from "@/assets/player/player-clip-dec-5.mp4.asset.json";
import decClip6 from "@/assets/player/player-clip-dec-6.mp4.asset.json";
import decClip7 from "@/assets/player/player-clip-dec-7.mp4.asset.json";
import decClip8 from "@/assets/player/player-clip-dec-8.mp4.asset.json";
import scene0612_1 from "@/assets/player/stellar-walker.mp4.asset.json";
import retiredWalker from "@/assets/player/banner-scene-0612-01.mp4.asset.json";
import scene0612_2 from "@/assets/player/banner-scene-0612-02.mp4.asset.json";
import scene0612_3 from "@/assets/player/banner-scene-0612-03.mp4.asset.json";
import scene0612_4 from "@/assets/player/banner-scene-0612-04.mp4.asset.json";
import scene0612_5 from "@/assets/player/banner-scene-0612-05.mp4.asset.json";
import scene0612_6 from "@/assets/player/banner-scene-0612-06.mp4.asset.json";
import scene0612_7 from "@/assets/player/banner-scene-0612-07.mp4.asset.json";
import img0612_1 from "@/assets/player/banner-image-0612-01.jpg.asset.json";
import img0612_2 from "@/assets/player/banner-image-0612-02.jpg.asset.json";
import bannerImg1 from "@/assets/player/banner-image-2612-01.jpg.asset.json";
import bannerImg2 from "@/assets/player/banner-image-2612-02.jpg.asset.json";
import bannerImg3 from "@/assets/player/banner-image-2612-03.jpg.asset.json";
import bannerImg4 from "@/assets/player/banner-image-2612-04.jpg.asset.json";
import bannerImg5 from "@/assets/player/banner-image-2612-05.jpg.asset.json";
import relicClip from "@/assets/background-december/relique-des-etoiles.mp4.asset.json";
import bannerMedia from "../../supabase/functions/_shared/bannerMedia.json";

export type BannerMediaKind = "video" | "image";
export type BannerMedia = { id: string; kind: BannerMediaKind; name: string; url?: string; path?: string };
export type BannerMediaState = { items: BannerMedia[]; index: number; auto: boolean; playing: boolean };
export const BANNER_IMAGE_DURATION_MS = 30_000;

export const BANNER_MEDIA_EVENT = "central20158:banner-media";
const CACHE_KEY = "central20158.banner-media.shared.v8";
/** Médias retirés de la bannière : ils disparaissent aussi des appareils qui les avaient en mémoire. */
const RETIRED_BANNER_IDS = ["banner-ca272126", "banner-c5e05e70", "banner-import-32", "banner-scene-0612-8"];
const INDEX_KEY = "central20158.banner-media.index.v2";
const BUCKET = "banner-media";
const ROW = "banner_media";

export const DEFAULT_BANNER_MEDIA: BannerMedia = {
  id: "default-video",
  kind: "image",
  name: "Loups nacrés",
  url: playerArtwork.url,
};

type Shared = { items: BannerMedia[]; auto: boolean; deleted?: string[] };
/** Vidéos du lecteur flottant, de la plus récente à la plus ancienne (l'image des loups reste en tête). */
export const PLAYER_CLIPS: BannerMedia[] = [
  { id: "banner-connexion-background-v2", kind: "video", name: "Connexion — néons 02", url: "/media/connexion/connexion-background-v2.mp4" },
  { id: "banner-connexion-background-v1", kind: "video", name: "Connexion — néons 01", url: "/media/connexion/connexion-background-v1.mp4" },
  { id: "banner-relique-glace", kind: "video", name: "Relique des étoiles", url: relicClip.url },
];
/** Anciennes vidéos du lecteur, retirées le 8 décembre : rejouées sur la page Moments. */
export const FORMER_PLAYER_CLIPS: BannerMedia[] = [
  { id: "banner-scene-0612-1", kind: "video", name: "Cité orbitale", url: scene0612_1.url },
  { id: "banner-scene-0612-2", kind: "video", name: "Patrouille stellaire", url: scene0612_2.url },
  { id: "banner-scene-0612-3", kind: "video", name: "Horizon néon", url: scene0612_3.url },
  { id: "banner-scene-0612-4", kind: "video", name: "Escadre du crépuscule", url: scene0612_4.url },
  { id: "banner-scene-0612-5", kind: "video", name: "Port des étoiles", url: scene0612_5.url },
  { id: "banner-scene-0612-6", kind: "video", name: "Sentinelle chromée", url: scene0612_6.url },
  { id: "banner-scene-0612-7", kind: "video", name: "Traversée lumineuse", url: scene0612_7.url },
  { id: "player-dec-2", kind: "video", name: "Clip 01", url: decClip2.url },
  { id: "player-dec-3", kind: "video", name: "Clip 02", url: decClip3.url },
  { id: "player-dec-4", kind: "video", name: "Clip 03", url: decClip4.url },
  { id: "player-dec-5", kind: "video", name: "Clip 04", url: decClip5.url },
  { id: "player-dec-6", kind: "video", name: "Clip 05", url: decClip6.url },
  { id: "player-dec-7", kind: "video", name: "Clip 06", url: decClip7.url },
  { id: "player-dec-8", kind: "video", name: "Clip 07", url: decClip8.url },
];
/** Images de la bannière, placées après les vidéos (noms numérotés, sans texte de source). */
export const PLAYER_IMAGES: BannerMedia[] = [
  { id: "banner-image-0612-1", kind: "image", name: "Portrait nacré", url: img0612_1.url },
  { id: "banner-image-0612-2", kind: "image", name: "Héros en pied", url: img0612_2.url },
  ...[bannerImg1, bannerImg2, bannerImg3, bannerImg4, bannerImg5].map((img, i) => ({
  id: `player-image-2612-${i + 1}`, kind: "image", name: `Image ${String(i + 1).padStart(2, "0")}`, url: img.url,
}) as BannerMedia),
];
/** Vidéos et clips retirés du lecteur le 1er décembre : gardés dans le panneau des fonds. */
export const RETIRED_PLAYER_CLIPS = [
  { id: "player-lion-samourai", name: "Lion samouraï", url: lionClip.url },
  { id: "player-heroine-ville", name: "Héroïne ville", url: heroineClip.url },
  { id: "player-ecureuil-neon", name: "Écureuil néon", url: squirrelClip.url },
];
export const getBannerMediaStaticUrl = (file: string) => `/media/banner/${encodeURIComponent(file)}`;
export const getBannerAudioStaticUrl = (id: string) => `/audio/banner/${encodeURIComponent(id)}.mp3`;

export const DRIVE_BANNER_MEDIA: BannerMedia[] = bannerMedia.media.map((asset) => {
  if (asset.kind !== "image" && asset.kind !== "video") {
    throw new Error(`Unsupported banner media kind: ${asset.kind}`);
  }
  if (!asset.publicFile) throw new Error(`Missing public file for banner media: ${asset.id}`);
  return {
    id: `banner-drive-${asset.id}`,
    kind: asset.kind,
    name: asset.title,
    url: getBannerMediaStaticUrl(asset.publicFile),
  };
});

/** Vidéos Drive retirées du lecteur ; gardées dans le panneau des fonds. */
export const RETIRED_DRIVE_BANNER_VIDEOS = DRIVE_BANNER_MEDIA.filter((item) => item.kind === "video");
/** Images Drive portant le titre « yinwinwlo / Tokyo Squad » : retirées du lecteur. */
export const RETIRED_DRIVE_BANNER_IMAGES = DRIVE_BANNER_MEDIA.filter((item) => item.kind === "image");

export const BANNER_AUDIO_TRACKS = bannerMedia.audio.map((track) => ({
  ...track,
  url: getBannerAudioStaticUrl(track.id),
}));

/**
 * Anciens médias intégrés retirés du lecteur flottant (aucun ne montre de loup) :
 * ils restent proposés dans le panneau des fonds, mais disparaissent aussi du
 * lecteur sur les appareils qui les avaient gardés en mémoire.
 */
export const RETIRED_FROM_PLAYER = [
  { id: undefined, url: retiredWalker.url },
  ...[...importedBackgroundVideos, ...additionalFloatingVideos, ...MIX_BANNER, ...DRIVE_MIX_VIDEOS].map(clip => ({ id: clip.id, url: clip.url })),
  { id: "banner-5865856868638", url: undefined },
  { id: "banner-7856586868", url: undefined },
  { id: "banner-455555223", url: undefined },
  { id: "banner-896829f9", url: undefined },
  ...FORMER_PLAYER_CLIPS.map(clip => ({ id: clip.id, url: clip.url })),
  ...[...RETIRED_PLAYER_CLIPS, ...RETIRED_DRIVE_BANNER_VIDEOS, ...RETIRED_DRIVE_BANNER_IMAGES].map(clip => ({ id: clip.id, url: clip.url })),
];
const retiredIds = new Set([...RETIRED_BANNER_IDS, ...RETIRED_FROM_PLAYER.map(item => item.id)]);
const retiredUrls = new Set(RETIRED_FROM_PLAYER.map(item => item.url).filter(Boolean));
const BUILT_IN_MEDIA = [...PLAYER_CLIPS, ...PLAYER_IMAGES];
const builtInIds = new Set(BUILT_IN_MEDIA.map((item) => item.id));
const builtInUrls = new Set(BUILT_IN_MEDIA.map((item) => item.url));
const fallback: Shared = { items: [DEFAULT_BANNER_MEDIA, ...BUILT_IN_MEDIA], auto: true };

export const reconcileBuiltIns = (state: Shared): Shared => {
  const kept = state.items
    .filter((item) => !retiredIds.has(item.id) && !(item.url && retiredUrls.has(item.url)))
    .filter((item) =>
      item.id !== "default-video"
      && !item.url?.startsWith("/footer-banner-background.")
      && !builtInIds.has(item.id)
      && !builtInUrls.has(item.url),
    );
  const seen = new Set<string>();
  const unique = [{ ...DEFAULT_BANNER_MEDIA }, ...BUILT_IN_MEDIA, ...kept].filter((item) => {
    const keys = [item.id, item.url, item.path, item.path?.split("/").pop()?.replace(/^\d+[-_]/, "")].filter(Boolean) as string[];
    if (keys.some((k) => seen.has(k))) return false;
    keys.forEach((k) => seen.add(k));
    return true;
  });
  return { ...state, items: unique.filter(item => !state.deleted?.includes(item.id)) };
};

let shared: Shared = (() => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) return reconcileBuiltIns(JSON.parse(raw) as Shared);
    const previous = localStorage.getItem("central20158.banner-media.shared.v6") || localStorage.getItem("central20158.banner-media.shared.v5") || localStorage.getItem("central20158.banner-media.shared.v4");
    if (previous) {
      const saved = JSON.parse(previous) as Shared;
      if (Array.isArray(saved.items)) {
        const kept = saved.items.filter((item) => !RETIRED_BANNER_IDS.includes(item.id));
        const migrated = reconcileBuiltIns({ ...saved, items: kept });
        localStorage.setItem(CACHE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch { /* ignore */ }
  return reconcileBuiltIns(fallback);
})();
// Nouveau départ aléatoire à chaque chargement de page, pour ne pas toujours commencer par le même média.
let index = shared.items.length ? Math.floor(Math.random() * shared.items.length) : 0;

/**
 * Ordre de lecture aléatoire non répétitif : chaque média passe une fois avant
 * qu'un nouveau tirage mélangé reprenne, sans remettre le média courant en tête.
 * L'ordre est gardé par appareil pour continuer le cycle au fil des visites.
 */
const ORDER_KEY = "central20158.banner-media.playorder.v3";
let playOrder: string[] | null = null;
let playOrderLoaded = false;

/**
 * Tirage « du plus récent au moins récent, avec variation » : les vidéos du
 * lecteur (PLAYER_CLIPS) passent d'abord, puis les autres de la plus récemment
 * ajoutée à la plus ancienne ; une part d'aléa mélange les voisins à chaque cycle.
 */
const recencyRank = (id: string, position: number, total: number) => {
  const fresh = PLAYER_CLIPS.findIndex(v => v.id === id);
  if (fresh >= 0) return fresh / total;
  return (PLAYER_CLIPS.length + (total - 1 - position)) / total;
};

/** Distribute pictures through the video cycle rather than collecting them in one block. */
const spaceImages = (ids: string[]) => {
  const images = ids.filter(id => shared.items.find(item => item.id === id)?.kind === "image");
  const videos = ids.filter(id => !images.includes(id));
  if (!videos.length || !images.length) return ids;
  const ordered: string[] = [];
  let imageIndex = 0;
  videos.forEach((id, i) => {
    ordered.push(id);
    const target = Math.floor((i + 1) * images.length / videos.length);
    while (imageIndex < target) ordered.push(images[imageIndex++]);
  });
  return ordered;
};
const shuffleIds = (ids: string[]) => {
  const total = ids.length;
  return spaceImages(ids
    .map((id, position) => ({ id, key: recencyRank(id, position, total) + Math.random() * 0.3 }))
    .sort((a, b) => a.key - b.key)
    .map(x => x.id));
};

const loadPlayOrder = (): string[] => {
  const ids = shared.items.map(m => m.id);
  const initializing = !playOrderLoaded;
  if (initializing) {
    playOrderLoaded = true;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(ORDER_KEY) ?? 'null');
      if (Array.isArray(saved)) playOrder = [...new Set(saved.filter((id): id is string => typeof id === 'string'))];
    } catch { /* Session-only order if storage is unavailable. */ }
  }
  const kept = (playOrder ?? []).filter(id => ids.includes(id));
  const missing = shuffleIds(ids.filter(id => !kept.includes(id)));
  playOrder = [...kept, ...missing];
  if (initializing || missing.length) playOrder = spaceImages(playOrder);
  // Rotate once at startup, never on each peek/step: otherwise the cursor never reaches the cycle end.
  if (initializing) {
    const currentId = shared.items[norm(index)]?.id;
    const at = playOrder.indexOf(currentId);
    if (at > 0) playOrder = [...playOrder.slice(at), ...playOrder.slice(0, at)];
  }
  savePlayOrder();
  return playOrder;
};

const savePlayOrder = () => {
  try { localStorage.setItem(ORDER_KEY, JSON.stringify(playOrder)); } catch { /* ignore */ }
};

const emit = () => window.dispatchEvent(new Event(BANNER_MEDIA_EVENT));
const norm = (i: number) => (shared.items.length ? ((i % shared.items.length) + shared.items.length) % shared.items.length : 0);

const PLAYING_KEY = "central20158.banner-playing.v2";
export const getBannerMediaState = (): BannerMediaState => ({ items: shared.items, auto: shared.auto, index: norm(index), playing: localStorage.getItem(PLAYING_KEY) === "playing" });
export const setBannerPlaying = (playing: boolean) => { localStorage.setItem(PLAYING_KEY, playing ? "playing" : "paused"); window.dispatchEvent(new Event(BANNER_MEDIA_EVENT)); };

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
  if (data?.value && Array.isArray((data.value as Shared).items)) applyShared(reconcileBuiltIns(data.value as Shared));
};

/** Résultat d'une modification : soit elle est partagée, soit elle reste locale. */
export type SaveResult = { message: string | null; localOnly: boolean };

const LOCAL_NOTE =
  "Changement enregistré sur cet appareil seulement : la bannière des autres visiteurs ne change pas.";

/** Enregistre sur le serveur (administrateur requis) ; sinon, garde le choix en local. */
const saveShared = async (next: Shared): Promise<SaveResult> => {
  const { error } = await supabase.from("site_appearance").upsert({ id: ROW, value: next as never, updated_at: new Date().toISOString() });
  applyShared(next);
  return error ? { message: LOCAL_NOTE, localOnly: true } : { message: null, localOnly: false };
};

export const setBannerMediaShared = (next: Partial<Shared>) => saveShared({ ...shared, ...next });

export const setBannerMediaIndex = (i: number) => {
  index = norm(i);
  try { localStorage.setItem(INDEX_KEY, String(index)); } catch { /* ignore */ }
  emit();
};
export const stepBannerMedia = (delta: number) => {
  let ids = loadPlayOrder();
  const currentId = shared.items[norm(index)]?.id;
  let pos = ids.indexOf(currentId);
  if (pos < 0) pos = 0;
  if (delta > 0) {
    pos += 1;
    if (pos >= ids.length && ids.length > 0) {
      // Cycle terminé : nouveau tirage mélangé, sans remettre le média courant en tête.
      const next = shuffleIds(ids);
      if (next.length > 1 && next[0] === currentId) {
        const swap = 1 + Math.floor(Math.random() * (next.length - 1));
        [next[0], next[swap]] = [next[swap], next[0]];
      }
      playOrder = next;
      ids = next;
      savePlayOrder();
      pos = 0;
    }
  } else {
    pos = (pos - 1 + ids.length) % ids.length;
  }
  const target = shared.items.findIndex(m => m.id === ids[pos]);
  if (target >= 0) setBannerMediaIndex(target);
};

/** Prochain média de la liste de lecture (sans tirage), pour le précharger avant la fin du courant. */
export const peekNextBannerMedia = (): BannerMedia | undefined => {
  const ids = loadPlayOrder();
  const currentId = shared.items[norm(index)]?.id;
  const pos = ids.indexOf(currentId);
  if (pos < 0 || pos + 1 >= ids.length) return undefined;
  return shared.items.find(m => m.id === ids[pos + 1]);
};

/** Vidéos utilisables pour le mode multi-lecteurs (les images restent dans la bannière seule). */
export const countBannerVideos = () => shared.items.filter(m => m.kind === "video").length;

/**
 * Projections select distinct videos without moving the main decoder or its cycle cursor.
 */
export const pickMultiVideos = (count: number): BannerMedia[] => {
  const ids = loadPlayOrder();
  const currentId = shared.items[norm(index)]?.id;
  let pos = ids.indexOf(currentId);
  if (pos < 0) pos = 0;
  const picked: BannerMedia[] = [];
  let guard = ids.length;
  while (picked.length < count && guard-- > 0) {
    pos = (pos + 1) % ids.length;
    const id = ids[pos];
    if (id === currentId || picked.some(m => m.id === id)) continue;
    const media = shared.items.find(m => m.id === id);
    const cur = shared.items.find(m => m.id === currentId);
    const same = (a?: BannerMedia, b?: BannerMedia) => !!a && !!b && ((!!a.url && a.url === b.url) || (!!a.path && a.path === b.path));
    if (same(media, cur) || picked.some(m => same(m, media))) continue;
    if (media && media.kind === "video") picked.push(media);
  }
  return picked;
};

export const addBannerFile = async (file: File): Promise<SaveResult> => {
  const ext = file.name.split(".").pop() || "bin";
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (error) return { message: "Envoi refusé : réservé aux administrateurs. Vous pouvez choisir parmi les médias publiés.", localOnly: false };
  return saveShared({ ...shared, items: [...shared.items, { id: path, path, kind: file.type.startsWith("video") ? "video" : "image", name: file.name }] });
};

export const removeBannerMedia = async (id: string): Promise<SaveResult> => {
  const item = shared.items.find((m) => m.id === id);
  const next = { ...shared, deleted: [...new Set([...(shared.deleted ?? []), id])], items: shared.items.filter((m) => m.id !== id) };
  const { error } = await supabase.from("site_appearance").upsert({ id: ROW, value: next as never, updated_at: new Date().toISOString() });
  if (error) return { message: "Retrait refusé : connectez-vous avec votre compte autorisé.", localOnly: false };
  applyShared(next);
  const result = { message: null, localOnly: false };
  if (!result.localOnly && item?.path) await supabase.storage.from(BUCKET).remove([item.path]);
  return result;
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
