import legacyVideo from "@/assets/background-video-premier.mp4.asset.json";
import video1 from "@/assets/9cb5026160_1.mp4.asset.json";
import video2 from "@/assets/9cb5061620_1.mp4.asset.json";
import video3 from "@/assets/9cb5063160_1.mp4.asset.json";
import video4 from "@/assets/9cb5061260_1.mp4.asset.json";
import video5 from "@/assets/9cb5206160_1.mp4.asset.json";

export type BackgroundVideoOption = {
  id: string;
  label: string;
  url: string;
};

export const BACKGROUND_VIDEOS: BackgroundVideoOption[] = [
  { id: "bg-1", label: "Fond 1", url: video1.url },
  { id: "bg-legacy", label: "Fond d'origine", url: legacyVideo.url },
  { id: "bg-2", label: "Fond 2", url: video2.url },
  { id: "bg-3", label: "Fond 3", url: video3.url },
  { id: "bg-4", label: "Fond 4", url: video4.url },
  { id: "bg-5", label: "Fond 5", url: video5.url },
];

export const DEFAULT_BACKGROUND_VIDEO_ID = BACKGROUND_VIDEOS[0].id;
export const BACKGROUND_VIDEO_STORAGE_KEY = "ree3franc:background-video";
export const BACKGROUND_VIDEO_EVENT = "ree3franc:background-video-change";

export const getStoredBackgroundVideoId = (): string => {
  try {
    const stored = localStorage.getItem(BACKGROUND_VIDEO_STORAGE_KEY);
    if (stored && BACKGROUND_VIDEOS.some((video) => video.id === stored)) return stored;
  } catch {
    /* ignore */
  }
  return DEFAULT_BACKGROUND_VIDEO_ID;
};

export const getBackgroundVideoById = (id: string): BackgroundVideoOption =>
  BACKGROUND_VIDEOS.find((video) => video.id === id) ?? BACKGROUND_VIDEOS[0];

export const setBackgroundVideoId = (id: string) => {
  try {
    localStorage.setItem(BACKGROUND_VIDEO_STORAGE_KEY, id);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(BACKGROUND_VIDEO_EVENT, { detail: id }));
};
