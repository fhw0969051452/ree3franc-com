import { getConfiguredBackgroundScenes } from "@/lib/backgroundSlideshowConfig";

export const VIDEO_SELECTION_EVENT = "gtgwhte:video-selection";
const key = (locale: string) => `gtgwhte:video-selection:${locale}`;

export function getSelectedVideoIds(locale: string): string[] | null {
  try {
    const raw = localStorage.getItem(key(locale));
    if (raw === null) return null;
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : null;
  } catch { return null; }
}

export function setSelectedVideoIds(locale: string, ids: string[]): void {
  localStorage.setItem(key(locale), JSON.stringify(ids));
  window.dispatchEvent(new Event(VIDEO_SELECTION_EVENT));
}

export function getSelectedBackgroundScenes(locale: string, renew = false) {
  const selected = getSelectedVideoIds(locale);
  return getConfiguredBackgroundScenes(renew).filter(scene => selected === null || selected.includes(scene.id));
}
