import { useEffect, useState } from "react";
import { BACKGROUND_SLIDESHOW_EVENT, isBackgroundMediaDeleted } from "@/lib/backgroundSlideshowConfig";
import type { BackgroundVideoOption } from "@/lib/backgroundVideos";
import { readRotationDuration, saveRotationDuration } from "@/lib/rotationDuration";

export const GTGWHTE_IMAGE_INTERVAL_MS = 80_000;
export const GTGWHTE_IMAGES: BackgroundVideoOption[] = Array.from({ length: 15 }, (_, index) => {
  const number = String(index + 1).padStart(2, "0");
  return { id: `gtgwhte-image-${number}`, label: `GTGWHTE ${number}`, url: `/gtgwhte-backgrounds/image-${number}.webp`, mediaType: "image" };
});

const EVENT = "gtgwhte:image-slideshow";
const PLAYING_KEY = "gtgwhte:image-slideshow-playing";
const DURATION_KEY = "gtgwhte:image-slideshow-seconds";
const selectionKey = (locale: string) => `gtgwhte:image-slideshow-selection:${locale}`;
export const readImageSlideshowDuration = () => readRotationDuration(DURATION_KEY, GTGWHTE_IMAGE_INTERVAL_MS);
export const saveImageSlideshowDuration = (seconds: number) => saveRotationDuration(DURATION_KEY, seconds, EVENT);

export function getImageSlideshowPlaying(): boolean {
  try { return localStorage.getItem(PLAYING_KEY) !== "off"; }
  catch { return true; }
}

export function getSelectedGtgwhteImages(locale: string): BackgroundVideoOption[] {
  let selected: string[] | null = null;
  try {
    const raw = localStorage.getItem(selectionKey(locale));
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) selected = parsed.filter((id): id is string => typeof id === "string");
    }
  } catch { /* use the default selection */ }
  return GTGWHTE_IMAGES.filter(image => !isBackgroundMediaDeleted(image.url) && (selected === null || selected.includes(image.id)));
}

export function setImageSlideshowPlaying(playing: boolean): void {
  localStorage.setItem(PLAYING_KEY, playing ? "on" : "off");
  window.dispatchEvent(new Event(EVENT));
}

export function toggleGtgwhteImage(id: string, locale: string): void {
  const selected = getSelectedGtgwhteImages(locale).map(image => image.id);
  const next = selected.includes(id) ? selected.filter(value => value !== id) : [...selected, id];
  setGtgwhteImageSelection(next, locale);
}

export function setGtgwhteImageSelection(ids: string[], locale: string): void {
  localStorage.setItem(selectionKey(locale), JSON.stringify(ids));
  window.dispatchEvent(new Event(EVENT));
}

export function useGtgwhteSlideshow(locale: string) {
  const [, setRevision] = useState(0);
  useEffect(() => {
    const sync = () => setRevision(value => value + 1);
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    window.addEventListener(BACKGROUND_SLIDESHOW_EVENT, sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener("storage", sync); window.removeEventListener(BACKGROUND_SLIDESHOW_EVENT, sync); };
  }, []);
  return { playing: getImageSlideshowPlaying(), images: getSelectedGtgwhteImages(locale), duration: readImageSlideshowDuration() };
}
