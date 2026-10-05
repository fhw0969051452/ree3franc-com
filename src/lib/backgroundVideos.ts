import latestVideo from "@/assets/9cb502619925524560_1.mp4.asset.json";
import legacyVideo from "@/assets/background-video-premier.mp4.asset.json";
import newDefaultVideo from "@/assets/9cb5026199254560_1.mp4.asset.json";
import video1 from "@/assets/9cb5026160_1.mp4.asset.json";
import video2 from "@/assets/9cb5061620_1.mp4.asset.json";
import video3 from "@/assets/9cb5063160_1.mp4.asset.json";
import video4 from "@/assets/9cb5061260_1.mp4.asset.json";
import video5 from "@/assets/9cb5206160_1.mp4.asset.json";

const defaultBackgroundImage = "/footer-banner-background.jpg";

export type BackgroundVideoOption = {
  id: string;
  label: string;
  url: string;
  mediaType?: "image" | "video";
};

export const BACKGROUND_VIDEOS: BackgroundVideoOption[] = [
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
// Fond par défaut : uniquement l'image fournie (la vidéo a été remplacée).
export const DEFAULT_BACKGROUND_VIDEO_SEQUENCE = ["bg-contact"];
export const BACKGROUND_VIDEO_STORAGE_KEY = "ree3franc:background-video";
const BACKGROUND_VIDEO_DEFAULT_MIGRATION_KEY = "ree3franc:background-video-default:v6";
export const BACKGROUND_VIDEO_PAGES_KEY = "ree3franc:background-video-pages";
export const BACKGROUND_VIDEO_PLAYBACK_KEY = "ree3franc:background-video-playback";
export const BACKGROUND_VIDEO_EVENT = "ree3franc:background-video-change";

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
      localStorage.setItem(BACKGROUND_VIDEO_DEFAULT_MIGRATION_KEY, "done");
      if (!stored || stored === "bg-1" || stored === "bg-new-default" || stored === "bg-latest") {
        localStorage.setItem(BACKGROUND_VIDEO_STORAGE_KEY, DEFAULT_BACKGROUND_VIDEO_ID);
        return DEFAULT_BACKGROUND_VIDEO_ID;
      }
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

export const getBackgroundVideoById = (id: string): BackgroundVideoOption =>
  BACKGROUND_VIDEOS.find((video) => video.id === id) ?? BACKGROUND_VIDEOS[0];

/** Le nouveau fond ouvre la séquence, puis redonne la main au fond précédent. */
export const getBackgroundVideoSequence = (id: string): BackgroundVideoOption[] => {
  if (id !== DEFAULT_BACKGROUND_VIDEO_ID) return [getBackgroundVideoById(id)];
  return DEFAULT_BACKGROUND_VIDEO_SEQUENCE.map(getBackgroundVideoById);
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
