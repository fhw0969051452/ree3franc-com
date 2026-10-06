import latestVideo from "@/assets/9cb502619925524560_1.mp4.asset.json";
import legacyVideo from "@/assets/background-video-premier.mp4.asset.json";
import newDefaultVideo from "@/assets/9cb5026199254560_1.mp4.asset.json";
import video1 from "@/assets/9cb5026160_1.mp4.asset.json";
import video2 from "@/assets/9cb5061620_1.mp4.asset.json";
import video3 from "@/assets/9cb5063160_1.mp4.asset.json";
import video4 from "@/assets/9cb5061260_1.mp4.asset.json";
import video5 from "@/assets/9cb5206160_1.mp4.asset.json";
import animeLatest from "@/assets/background-anime-latest.webp.asset.json";
import anime02 from "@/assets/background-anime-02.webp.asset.json";
import anime03 from "@/assets/background-anime-03.webp.asset.json";
import anime04 from "@/assets/background-anime-04.png.asset.json";
import anime05 from "@/assets/background-anime-05.webp.asset.json";
import anime06 from "@/assets/background-anime-06.webp.asset.json";
import anime07 from "@/assets/background-anime-07.webp.asset.json";

const defaultBackgroundImage = "/footer-banner-background.jpg";

export type BackgroundVideoOption = {
  id: string;
  label: string;
  url: string;
  mediaType?: "image" | "video";
};

export const BACKGROUND_VIDEOS: BackgroundVideoOption[] = [
  { id: "bg-anime-latest", label: "Fond anime 1", url: animeLatest.url, mediaType: "image" },
  { id: "bg-anime-02", label: "Fond anime 2", url: anime02.url, mediaType: "image" },
  { id: "bg-anime-03", label: "Fond anime 3", url: anime03.url, mediaType: "image" },
  { id: "bg-anime-04", label: "Fond anime 4", url: anime04.url, mediaType: "image" },
  { id: "bg-anime-05", label: "Fond anime 5", url: anime05.url, mediaType: "image" },
  { id: "bg-anime-06", label: "Fond anime 6", url: anime06.url, mediaType: "image" },
  { id: "bg-anime-07", label: "Fond anime 7", url: anime07.url, mediaType: "image" },
  { id: "bg-contact", label: "Fond image", url: defaultBackgroundImage, mediaType: "image" },
  { id: "bg-latest", label: "Fond 1", url: latestVideo.url },
  { id: "bg-new-default", label: "Fond 2", url: newDefaultVideo.url },
  { id: "bg-1", label: "Fond 3", url: video1.url },
  { id: "bg-legacy", label: "Fond d'origine", url: legacyVideo.url },
  { id: "bg-2", label: "Fond 4", url: video2.url },
  { id: "bg-3", label: "Fond 5", url: video3.url },
  { id: "bg-4", label: "Fond 6", url: video4.url },
  { id: "bg-5", label: "Fond 7", url: video5.url },
];

export const DEFAULT_BACKGROUND_VIDEO_ID = BACKGROUND_VIDEOS[0].id;
// La dernière image reçue ouvre le diaporama, puis les autres défilent dans l'ordre.
export const DEFAULT_BACKGROUND_VIDEO_SEQUENCE = [
  "bg-anime-latest",
  "bg-anime-02",
  "bg-anime-03",
  "bg-anime-04",
  "bg-anime-05",
  "bg-anime-06",
  "bg-anime-07",
];
export const BACKGROUND_VIDEO_STORAGE_KEY = "lovanet:background-video";
const BACKGROUND_VIDEO_DEFAULT_MIGRATION_KEY = "lovanet:background-video-default:v7";
export const BACKGROUND_VIDEO_PAGES_KEY = "lovanet:background-video-pages";
export const BACKGROUND_VIDEO_PLAYBACK_KEY = "lovanet:background-video-playback";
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
    const migrated = localStorage.getItem(BACKGROUND_VIDEO_DEFAULT_MIGRATION_KEY) === "done";
    if (!migrated) {
      // Nouveau diaporama anime par défaut : on réinitialise une seule fois.
      localStorage.setItem(BACKGROUND_VIDEO_DEFAULT_MIGRATION_KEY, "done");
      localStorage.setItem(BACKGROUND_VIDEO_STORAGE_KEY, DEFAULT_BACKGROUND_VIDEO_ID);
      return DEFAULT_BACKGROUND_VIDEO_ID;
    }
    if (stored && BACKGROUND_VIDEOS.some((video) => video.id === stored)) return stored;
  } catch {
    /* ignore */
  }
  return DEFAULT_BACKGROUND_VIDEO_ID;
};

/** Vidéo retenue pour la page demandée. */
export const getStoredBackgroundVideoId = (pathname?: string): string => {
  const perPage = readMap(BACKGROUND_VIDEO_PAGES_KEY)[getPageKey(pathname)];
  if (perPage && BACKGROUND_VIDEOS.some((video) => video.id === perPage)) return perPage;
  return getGlobalBackgroundVideoId();
};

/* ---- Diaporama manuel : images ajoutées par le visiteur + liste à faire défiler ---- */
const CUSTOM_BACKGROUNDS_KEY = "central:custom-backgrounds";
const SLIDESHOW_KEY = "central:background-slideshow";

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

export const getCustomBackgrounds = (): BackgroundVideoOption[] =>
  readJson<BackgroundVideoOption[]>(CUSTOM_BACKGROUNDS_KEY, []);

export const getAllBackgrounds = (): BackgroundVideoOption[] => [
  ...getCustomBackgrounds(),
  ...BACKGROUND_VIDEOS,
];

export const getSlideshowIds = (): string[] => {
  const all = getAllBackgrounds();
  const ids = readJson<string[] | null>(SLIDESHOW_KEY, null) ?? DEFAULT_BACKGROUND_VIDEO_SEQUENCE;
  return ids.filter((id) => all.some((item) => item.id === id));
};

const notify = () => window.dispatchEvent(new CustomEvent(BACKGROUND_VIDEO_EVENT));

export const setSlideshowIds = (ids: string[]) => {
  localStorage.setItem(SLIDESHOW_KEY, JSON.stringify(ids));
  notify();
};

export const toggleSlideshowId = (id: string) => {
  const ids = getSlideshowIds();
  setSlideshowIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
};

export const addCustomBackground = (url: string, label: string): boolean => {
  const item: BackgroundVideoOption = { id: `custom-${Date.now()}`, label, url, mediaType: "image" };
  try {
    localStorage.setItem(CUSTOM_BACKGROUNDS_KEY, JSON.stringify([item, ...getCustomBackgrounds()]));
  } catch {
    return false; // stockage du navigateur plein
  }
  setSlideshowIds([item.id, ...getSlideshowIds()]);
  return true;
};

export const removeCustomBackground = (id: string) => {
  localStorage.setItem(
    CUSTOM_BACKGROUNDS_KEY,
    JSON.stringify(getCustomBackgrounds().filter((item) => item.id !== id)),
  );
  setSlideshowIds(getSlideshowIds().filter((x) => x !== id));
};

export const getBackgroundVideoById = (id: string): BackgroundVideoOption =>
  getAllBackgrounds().find((video) => video.id === id) ?? BACKGROUND_VIDEOS[0];

/** Le fond par défaut lance le diaporama choisi par le visiteur. */
export const getBackgroundVideoSequence = (id: string): BackgroundVideoOption[] => {
  if (id !== DEFAULT_BACKGROUND_VIDEO_ID) return [getBackgroundVideoById(id)];
  const ids = getSlideshowIds();
  return (ids.length ? ids : [DEFAULT_BACKGROUND_VIDEO_ID]).map(getBackgroundVideoById);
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
  return value !== "paused";
};

export const setBackgroundVideoPlaying = (playing: boolean, pathname?: string) => {
  const map = readMap(BACKGROUND_VIDEO_PLAYBACK_KEY);
  map[getPageKey(pathname)] = playing ? "playing" : "paused";
  writeMap(BACKGROUND_VIDEO_PLAYBACK_KEY, map);
  emit();
};
