import latestVideo from "@/assets/9cb502619925524560_1.mp4.asset.json";
import { isBackgroundMediaDeleted } from "@/lib/backgroundSlideshowConfig";
import legacyVideo from "@/assets/background-video-premier.mp4.asset.json";
import newDefaultVideo from "@/assets/9cb5026199254560_1.mp4.asset.json";
import video1 from "@/assets/9cb5026160_1.mp4.asset.json";
import video2 from "@/assets/9cb5061620_1.mp4.asset.json";
import video3 from "@/assets/9cb5063160_1.mp4.asset.json";
import video4 from "@/assets/9cb5061260_1.mp4.asset.json";
import video5 from "@/assets/9cb5206160_1.mp4.asset.json";
import bg11 from "@/assets/background-anime-11.webp.asset.json";
import bg15 from "@/assets/background-anime-15.webp.asset.json";
import bg16 from "@/assets/background-anime-16.webp.asset.json";
import bg17 from "@/assets/background-anime-17.webp.asset.json";
import bg18 from "@/assets/background-anime-18.webp.asset.json";
import bg19 from "@/assets/background-anime-19.webp.asset.json";
import bg20 from "@/assets/background-anime-20.webp.asset.json";
import pausedStill from "@/assets/ferry-city-still.jpg.asset.json";
import bg21 from "@/assets/background-anime-21.webp.asset.json";
import bg22 from "@/assets/background-anime-22.webp.asset.json";
import bg23 from "@/assets/background-anime-23.webp.asset.json";
import bg24 from "@/assets/background-anime-24.png.asset.json";
import bg27 from "@/assets/background-anime-27.webp.asset.json";
import gardenStairs from "@/assets/space-background-1.webp.asset.json";
import gardenSky from "@/assets/space-background-2.webp.asset.json";

const defaultBackgroundImage = "/footer-banner-background.jpg";

import { MIX_FOREGROUND } from "@/lib/mixedVideos";
import { importedBackgroundVideos } from "@/lib/importedBackgroundVideos";
import { DRIVE_MIX_VIDEOS } from "@/lib/driveMixVideos";
import { MIX_BANNER } from "@/lib/mixedVideos";
import { additionalFloatingVideos } from "@/lib/additionalFloatingVideos";
import { RETIRED_PLAYER_CLIPS, RETIRED_DRIVE_BANNER_VIDEOS } from "@/lib/footerBannerMedia";
import playerClip from "@/assets/banner-5865856868638.webm.asset.json";
import playerGroup from "@/assets/7856586868.webp.asset.json";
import playerTerrace from "@/assets/455555223.webp.asset.json";
import playerStation from "@/assets/pixverse_i2i_ori_896829f9-68e4-46d2-b580-0ac8966daf5e.png.asset.json";
export type BackgroundVideoOption = {
  id: string;
  label: string;
  url: string;
  mediaType?: "image" | "video";
};

// Variantes générées (ffmpeg) à partir de /footer-banner-background.mp4.
const VARIANT_VIDEOS: BackgroundVideoOption[] = [
  ["reverse", "Fond inversé"], ["miroir", "Fond miroir"], ["ralenti", "Fond ralenti"], ["teinte-cyan", "Fond cyan"],
  ["teinte-violet", "Fond violet"], ["sunset", "Fond coucher de soleil"], ["zoom", "Fond zoom"],
  ["prisme", "Fond prisme"], ["lueur-cine", "Fond lueur cinéma"],
  ["film-1", "Film aube dorée"], ["film-2", "Film boucliers"], ["film-3", "Film bataille"], ["film-4", "Film nouveau monde"],
].map(([key, label]) => ({ id: `bg-var-${key}`, label, url: `/background-variants/fond-${key}.mp4`, mediaType: "video" as const }));

/**
 * Anciens médias du lecteur flottant : retirés du lecteur, ils restent au choix
 * dans le panneau des fonds (hors diaporama automatique).
 */
export const PLAYER_ARCHIVE_MEDIA: BackgroundVideoOption[] = [
  { id: "bg-player-clip", label: "Fond lecteur 01", url: playerClip.url, mediaType: "video" },
  ...[...additionalFloatingVideos, ...MIX_BANNER].map((clip, i) => ({
    id: `bg-player-${clip.id}`, label: `Fond lecteur ${String(i + 2).padStart(2, "0")}`, url: clip.url, mediaType: "video" as const,
  })),
  ...[...RETIRED_PLAYER_CLIPS, ...RETIRED_DRIVE_BANNER_VIDEOS].filter((clip): clip is typeof clip & { url: string } => Boolean(clip.url)).map((clip) => ({
    id: `bg-player-${clip.id}`, label: `Lecteur · ${clip.name}`, url: clip.url, mediaType: "video" as const,
  })),
  { id: "bg-player-img-group", label: "Image lecteur 1", url: playerGroup.url, mediaType: "image" },
  { id: "bg-player-img-terrace", label: "Image lecteur 2", url: playerTerrace.url, mediaType: "image" },
  { id: "bg-player-img-station", label: "Image lecteur 3", url: playerStation.url, mediaType: "image" },
];

export const BACKGROUND_VIDEOS: BackgroundVideoOption[] = [
  { id: "bg-pix-11", label: "Fond anime 4", url: bg11.url, mediaType: "image" },
  { id: "bg-pix-15", label: "Fond anime 8", url: bg15.url, mediaType: "image" },
  { id: "bg-pix-16", label: "Fond anime 9", url: bg16.url, mediaType: "image" },
  { id: "bg-pix-17", label: "Fond anime 10", url: bg17.url, mediaType: "image" },
  { id: "bg-pix-18", label: "Fond anime 11", url: bg18.url, mediaType: "image" },
  { id: "bg-pix-19", label: "Fond anime 12", url: bg19.url, mediaType: "image" },
  { id: "bg-pix-20", label: "Fond anime 13", url: bg20.url, mediaType: "image" },
  { id: "bg-pix-21", label: "Fond anime 14", url: bg21.url, mediaType: "image" },
  { id: "bg-pix-22", label: "Fond anime 15", url: bg22.url, mediaType: "image" },
  { id: "bg-pix-23", label: "Fond anime 16", url: bg23.url, mediaType: "image" },
  { id: "bg-pix-24", label: "Fond anime 17", url: bg24.url, mediaType: "image" },
  { id: "bg-pix-27", label: "Fond anime 20", url: bg27.url, mediaType: "image" },
  { id: "bg-garden-01", label: "Univers 1", url: gardenStairs.url, mediaType: "image" },
  { id: "bg-garden-02", label: "Univers 2", url: gardenSky.url, mediaType: "image" },
  { id: "bg-contact", label: "Fond image", url: defaultBackgroundImage, mediaType: "image" },
  { id: "bg-latest", label: "Fond par défaut — Fond 1", url: latestVideo.url },
  { id: "bg-new-default", label: "Fond 2", url: newDefaultVideo.url },
  { id: "bg-1", label: "Fond 3", url: video1.url },
  { id: "bg-legacy", label: "Fond d'origine", url: legacyVideo.url },
  { id: "bg-2", label: "Fond 4", url: video2.url },
  { id: "bg-3", label: "Fond 5", url: video3.url },
  { id: "bg-4", label: "Fond 6", url: video4.url },
  { id: "bg-5", label: "Fond 7", url: video5.url },
  ...VARIANT_VIDEOS,
  ...importedBackgroundVideos,
  ...DRIVE_MIX_VIDEOS.map((clip) => ({ id: `bg-drive-${clip.label}`, label: `Fond ${clip.label}`, url: clip.url, mediaType: "video" as const })),
  ...MIX_FOREGROUND,
  ...PLAYER_ARCHIVE_MEDIA,
];

// Fond vidéo par défaut; l'image fixe séparée sert de poster lorsque la lecture est en pause.
export const DEFAULT_BACKGROUND_VIDEO_ID = "bg-latest";
// En pause, la bannière encadrée disparaît et cette image fixe remplit tout l'écran.
export const PAUSED_STILL_BACKGROUND_ID = "bg-paused-still";
export const getPausedStillBackground = (): BackgroundVideoOption =>
  ({ id: PAUSED_STILL_BACKGROUND_ID, label: "Fond figé", url: pausedStill.url, mediaType: "image" });
// Le diaporama image reprend au fond ; les clips importés sont dans la bannière flottante.
const uniqueByUrl = (items: BackgroundVideoOption[]) =>
  items.filter((item, index) => items.findIndex((candidate) => candidate.url === item.url) === index);
const SLIDESHOW_IMAGES = uniqueByUrl(BACKGROUND_VIDEOS.filter((item) => item.id.startsWith("bg-pix-") || item.id.startsWith("bg-garden-")));
// Les 7 vidéos « Fond 1 à 7 » ouvrent le diaporama avec le fond d'origine.
const CORE_CLIP_IDS = new Set(["bg-latest", "bg-new-default", "bg-1", "bg-2", "bg-3", "bg-4", "bg-5", "bg-legacy"]);
const SLIDESHOW_CLIPS = uniqueByUrl(BACKGROUND_VIDEOS.filter((item) => /^bg-(mix|var|import|drive)-/.test(item.id) || CORE_CLIP_IDS.has(item.id)));
// M\u00e9lange : une image ouvre la s\u00e9quence, les autres sont r\u00e9parties r\u00e9guli\u00e8rement entre les vid\u00e9os.
export const DEFAULT_BACKGROUND_VIDEO_SEQUENCE = (() => {
  const mixed: BackgroundVideoOption[] = [];
  let placed = 0;
  if (SLIDESHOW_IMAGES.length) mixed.push(SLIDESHOW_IMAGES[placed++]);
  SLIDESHOW_CLIPS.forEach((clip, i) => {
    mixed.push(clip);
    const target = Math.floor(((i + 1) * (SLIDESHOW_IMAGES.length - 1)) / SLIDESHOW_CLIPS.length) + 1;
    while (placed < target) mixed.push(SLIDESHOW_IMAGES[placed++]);
  });
  mixed.push(...SLIDESHOW_IMAGES.slice(placed));
  return mixed.map((item) => item.id);
})();
const BACKGROUND_LOCALES = ["fr", "en", "es", "de", "it", "pt", "ja", "zh", "ko", "ar", "hi", "ru", "tr", "nl", "pl", "id", "th", "vi"] as const;
export const BACKGROUND_VIDEO_STORAGE_KEY = "lovanet:background-video";
const BACKGROUND_VIDEO_DEFAULT_MIGRATION_KEY = "lovanet:background-video-default:v10";
const PREVIOUS_DEFAULT_BACKGROUND_VIDEO_ID = "bg-pix-15";
const BACKGROUND_VIDEO_DEFAULT_RESTORE_MIGRATION_KEY = "lovanet:background-video-default:v11";
export const BACKGROUND_VIDEO_PAGES_KEY = "lovanet:background-video-pages";
export const BACKGROUND_VIDEO_PLAYBACK_KEY = "central:background-playback:v3";
export const BACKGROUND_VIDEO_EVENT = "lovanet:background-video-change";

/** Clé de page normalisée à partir du chemin courant. */
export const getPageKey = (pathname?: string): string => {
  const path = pathname ?? (typeof window !== "undefined" ? window.location.pathname : "/");
  const clean = path.replace(/\/+$/, "");
  return clean === "" ? "/" : clean;
};

const readMap = (key: string): Record<string, string> => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") return parsed as Record<string, string>;
  } catch {
    /* ignore */
  }
  return {};
};

const writeMap = (key: string, value: Record<string, string>) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
};

const emit = () => {
  window.dispatchEvent(new CustomEvent(BACKGROUND_VIDEO_EVENT));
};

/** Vidéo globale (repli lorsqu'aucun choix n'existe pour la page). */
export const getGlobalBackgroundVideoId = (): string => {
  try {
    const stored = localStorage.getItem(BACKGROUND_VIDEO_STORAGE_KEY);
    if (localStorage.getItem(BACKGROUND_VIDEO_DEFAULT_RESTORE_MIGRATION_KEY) !== "done") {
      localStorage.setItem(BACKGROUND_VIDEO_DEFAULT_RESTORE_MIGRATION_KEY, "done");
      localStorage.setItem(BACKGROUND_VIDEO_DEFAULT_MIGRATION_KEY, "done");
      if (!stored || stored === PREVIOUS_DEFAULT_BACKGROUND_VIDEO_ID) {
        localStorage.setItem(BACKGROUND_VIDEO_STORAGE_KEY, DEFAULT_BACKGROUND_VIDEO_ID);
        return DEFAULT_BACKGROUND_VIDEO_ID;
      }
    }
    const migrated = localStorage.getItem(BACKGROUND_VIDEO_DEFAULT_MIGRATION_KEY) === "done";
    if (!migrated) {
      // Activer le nouveau fond sans écraser un choix individuel de vidéo.
      localStorage.setItem(BACKGROUND_VIDEO_DEFAULT_MIGRATION_KEY, "done");
      // Une fois par appareil : retour au grand fond vidéo animé par défaut.
      {
        localStorage.setItem(BACKGROUND_VIDEO_STORAGE_KEY, DEFAULT_BACKGROUND_VIDEO_ID);
        localStorage.removeItem(BACKGROUND_VIDEO_PAGES_KEY);
        return DEFAULT_BACKGROUND_VIDEO_ID;
      }
    }
    if (stored && getAllBackgrounds().some((video) => video.id === stored)) return stored;
  } catch {
    /* ignore */
  }
  return DEFAULT_BACKGROUND_VIDEO_ID;
};

/** Vidéo retenue pour la page demandée. */
export const getStoredBackgroundVideoId = (pathname?: string): string => {
  const perPage = readMap(BACKGROUND_VIDEO_PAGES_KEY)[getPageKey(pathname)];
  if (perPage && getAllBackgrounds().some((video) => video.id === perPage)) return perPage;
  return getGlobalBackgroundVideoId();
};

/* ---- Diaporama manuel : chaque langue garde ses propres images et sa sélection. ---- */
const CUSTOM_BACKGROUNDS_KEY = "central:custom-backgrounds";
const SLIDESHOW_KEY = "central:background-slideshow:v2";
const LANGUAGE_BACKGROUNDS_VERSION = "v1";

const normalizeBackgroundLocale = (locale?: string): string =>
  locale && BACKGROUND_LOCALES.includes(locale as (typeof BACKGROUND_LOCALES)[number]) ? locale : "fr";

const localizedStorageKey = (key: string, locale?: string): string =>
  `${key}:${LANGUAGE_BACKGROUNDS_VERSION}:${normalizeBackgroundLocale(locale)}`;

const defaultSequenceForLocale = (locale?: string): string[] => {
  const normalized = normalizeBackgroundLocale(locale);
  if (normalized === "fr") return DEFAULT_BACKGROUND_VIDEO_SEQUENCE;
  const localeIndex = BACKGROUND_LOCALES.indexOf(normalized as (typeof BACKGROUND_LOCALES)[number]);
  const imageId = DEFAULT_BACKGROUND_VIDEO_SEQUENCE[localeIndex] ?? DEFAULT_BACKGROUND_VIDEO_SEQUENCE[0];
  return imageId ? [imageId] : [];
};

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

export const getCustomBackgrounds = (locale?: string): BackgroundVideoOption[] => {
  const localized = readJson<BackgroundVideoOption[] | null>(localizedStorageKey(CUSTOM_BACKGROUNDS_KEY, locale), null);
  if (localized) return localized;
  return normalizeBackgroundLocale(locale) === "fr"
    ? readJson<BackgroundVideoOption[]>(CUSTOM_BACKGROUNDS_KEY, [])
    : [];
};

export const getAllBackgrounds = (locale?: string): BackgroundVideoOption[] => [
  ...getCustomBackgrounds(locale),
  ...BACKGROUND_VIDEOS,
].filter(item => !isBackgroundMediaDeleted(item.url));

export const getSlideshowIds = (locale?: string): string[] => {
  const normalized = normalizeBackgroundLocale(locale);
  const all = getAllBackgrounds(normalized);
  const restartKey = localizedStorageKey('central:foreground-slides-after-removal-v7', normalized);
  if (readJson<boolean>(restartKey, false) !== true) {
    try {
      const ids = [...DEFAULT_BACKGROUND_VIDEO_SEQUENCE, ...getCustomBackgrounds(normalized).map(item => item.id)];
      localStorage.setItem(localizedStorageKey(SLIDESHOW_KEY, normalized), JSON.stringify(ids));
      localStorage.setItem(restartKey, 'true');
      return ids.filter(id => all.some(item => item.id === id));
    } catch { /* keep the saved selection when storage is unavailable */ }
  }
  const localized = readJson<string[] | null>(localizedStorageKey(SLIDESHOW_KEY, normalized), null);
  const legacyFrench = normalized === "fr" ? readJson<string[] | null>(SLIDESHOW_KEY, null) : null;
  const ids = localized ?? legacyFrench ?? defaultSequenceForLocale(normalized);
  return ids
    .filter((id) => all.some((item) => item.id === id))
    .filter((id, index, sequence) => {
      const item = all.find((candidate) => candidate.id === id);
      return item ? sequence.findIndex((candidateId) => all.find((candidate) => candidate.id === candidateId)?.url === item.url) === index : false;
    });
};

const notify = () => window.dispatchEvent(new CustomEvent(BACKGROUND_VIDEO_EVENT));

export const setSlideshowIds = (ids: string[], locale?: string) => {
  const all = getAllBackgrounds(locale);
  const uniqueIds = ids.filter((id, index, sequence) => {
    const item = all.find((candidate) => candidate.id === id);
    return item ? sequence.findIndex((candidateId) => all.find((candidate) => candidate.id === candidateId)?.url === item.url) === index : false;
  });
  localStorage.setItem(localizedStorageKey(SLIDESHOW_KEY, locale), JSON.stringify(uniqueIds));
  notify();
};

export const toggleSlideshowId = (id: string, locale?: string) => {
  const ids = getSlideshowIds(locale);
  setSlideshowIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id], locale);
};

export const addCustomBackground = (url: string, label: string, locale?: string): boolean => {
  const normalized = normalizeBackgroundLocale(locale);
  const item: BackgroundVideoOption = { id: `custom-${normalized}-${Date.now()}`, label, url, mediaType: "image" };
  try {
    localStorage.setItem(
      localizedStorageKey(CUSTOM_BACKGROUNDS_KEY, normalized),
      JSON.stringify([item, ...getCustomBackgrounds(normalized)]),
    );
  } catch {
    return false; // stockage du navigateur plein
  }
  setSlideshowIds([item.id, ...getSlideshowIds(normalized)], normalized);
  return true;
};

export const removeCustomBackground = (id: string, locale?: string) => {
  const normalized = normalizeBackgroundLocale(locale);
  localStorage.setItem(
    localizedStorageKey(CUSTOM_BACKGROUNDS_KEY, normalized),
    JSON.stringify(getCustomBackgrounds(normalized).filter((item) => item.id !== id)),
  );
  setSlideshowIds(getSlideshowIds(normalized).filter((x) => x !== id), normalized);
};

export const getBackgroundVideoById = (id: string, locale?: string): BackgroundVideoOption =>
  getAllBackgrounds(locale).find((video) => video.id === id) ?? getAllBackgrounds(locale)[0] ?? getPausedStillBackground();

/** Le fond par défaut lance le diaporama choisi par le visiteur. */
export const getBackgroundVideoSequence = (id: string, locale?: string): BackgroundVideoOption[] => {
  if (id !== DEFAULT_BACKGROUND_VIDEO_ID) return [getBackgroundVideoById(id, locale)];
  const ids = getSlideshowIds(locale);
  return (ids.length ? ids : defaultSequenceForLocale(locale)).filter(itemId => getAllBackgrounds(locale).some(item => item.id === itemId)).map((itemId) => getBackgroundVideoById(itemId, locale));
};

/** scope "page" = uniquement la page courante, "site" = tout le site. */
export const setBackgroundVideoId = (id: string, scope: "page" | "site" = "site", pathname?: string) => {
  if (scope === "page") {
    const map = readMap(BACKGROUND_VIDEO_PAGES_KEY);
    map[getPageKey(pathname)] = id;
    writeMap(BACKGROUND_VIDEO_PAGES_KEY, map);
  } else {
    try {
      localStorage.setItem(BACKGROUND_VIDEO_STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
    const map = readMap(BACKGROUND_VIDEO_PAGES_KEY);
    delete map[getPageKey(pathname)];
    writeMap(BACKGROUND_VIDEO_PAGES_KEY, map);
  }
  emit();
};

export const clearPageBackgroundVideo = (pathname?: string) => {
  const map = readMap(BACKGROUND_VIDEO_PAGES_KEY);
  delete map[getPageKey(pathname)];
  writeMap(BACKGROUND_VIDEO_PAGES_KEY, map);
  emit();
};

export const hasPageBackgroundVideo = (pathname?: string): boolean =>
  Boolean(readMap(BACKGROUND_VIDEO_PAGES_KEY)[getPageKey(pathname)]);

/** Lecture / pause, mémorisée par page. */
export const isBackgroundVideoPlaying = (pathname?: string): boolean => {
  const value = readMap(BACKGROUND_VIDEO_PLAYBACK_KEY)[getPageKey(pathname)];
  // Lecture automatique par défaut : seule une pause demandée par le visiteur l'arrête.
  return value !== "paused";
};

export const setBackgroundVideoPlaying = (playing: boolean, pathname?: string) => {
  const map = readMap(BACKGROUND_VIDEO_PLAYBACK_KEY);
  map[getPageKey(pathname)] = playing ? "playing" : "paused";
  writeMap(BACKGROUND_VIDEO_PLAYBACK_KEY, map);
  emit();
};
