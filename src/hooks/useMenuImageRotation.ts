import { useEffect, useState } from "react";
import { BACKGROUND_SLIDESHOW_EVENT } from "@/lib/backgroundSlideshowConfig";
import {
  IMAGE_THEME_EVENT, applyImageTheme, readImageThemeCode, readMenuImageDuration,
  readMenuImageRotation, providedImageThemes, rotateMenuImage,
} from "@/lib/imageMenuTheme";

export function useMenuImageRotation() {
  const [settings, setSettings] = useState(() => ({ enabled: readMenuImageRotation(), duration: readMenuImageDuration() }));
  useEffect(() => {
    const sync = () => setSettings({ enabled: readMenuImageRotation(), duration: readMenuImageDuration() });
    const syncStorage = () => { sync(); applyImageTheme(); };
    const syncExclusions = () => {
      if (readMenuImageRotation() && !providedImageThemes().some((theme) => theme.code === readImageThemeCode())) rotateMenuImage();
      else applyImageTheme();
    };
    window.addEventListener(IMAGE_THEME_EVENT, sync);
    window.addEventListener("storage", syncStorage);
    window.addEventListener(BACKGROUND_SLIDESHOW_EVENT, syncExclusions);
    syncExclusions();
    return () => {
      window.removeEventListener(IMAGE_THEME_EVENT, sync);
      window.removeEventListener("storage", syncStorage);
      window.removeEventListener(BACKGROUND_SLIDESHOW_EVENT, syncExclusions);
    };
  }, []);
  useEffect(() => {
    if (!settings.enabled) return;
    let timer: number | undefined;
    const schedule = () => {
      window.clearInterval(timer);
      if (!document.hidden) timer = window.setInterval(rotateMenuImage, settings.duration);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", schedule); };
  }, [settings.enabled, settings.duration]);
}
