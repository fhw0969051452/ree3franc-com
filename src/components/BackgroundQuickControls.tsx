import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useLocale } from "@/contexts/LocaleContext";
import BackgroundVideoPicker from "@/components/BackgroundVideoPicker";
import { BACKGROUND_VIDEO_EVENT, DEFAULT_BACKGROUND_VIDEO_ID, isBackgroundVideoPlaying, setBackgroundVideoId, setBackgroundVideoPlaying } from "@/lib/backgroundVideos";
import { saveImageSlideshowDuration, setImageSlideshowPlaying, useGtgwhteSlideshow } from "@/lib/gtgwhteBackgrounds";
import { RotationDurationControl } from "./RotationDurationControl";

export function BackgroundQuickControls() {
  const { locale } = useLocale();
  const { pathname } = useLocation();
  const images = useGtgwhteSlideshow(locale);
  const [videoPlaying, setVideoPlaying] = useState(() => isBackgroundVideoPlaying(pathname));
  const [error, setError] = useState("");
  useEffect(() => {
    const sync = () => setVideoPlaying(isBackgroundVideoPlaying(pathname));
    sync();
    window.addEventListener(BACKGROUND_VIDEO_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(BACKGROUND_VIDEO_EVENT, sync); window.removeEventListener("storage", sync); };
  }, [pathname]);
  const selectDefault = () => setBackgroundVideoId(DEFAULT_BACKGROUND_VIDEO_ID, "site", pathname);
  return <section className="mb-2 space-y-2 border-b border-border pb-2" aria-label="Fonds et diaporamas">
    <p className="text-xs font-semibold">Fonds et diaporamas</p>
    <div className="flex flex-wrap gap-1">
      <button type="button" className="nav-theme-chip rounded-full px-3 py-2 text-xs" aria-pressed={images.playing}
        onClick={() => { try { const next = !images.playing; setImageSlideshowPlaying(next); if (next) { selectDefault(); setBackgroundVideoPlaying(false, pathname); } setError(""); } catch { setError("Impossible d'enregistrer ce réglage."); } }}>
        Images : {images.playing ? "pause" : "lecture"}
      </button>
      <button type="button" className="nav-theme-chip rounded-full px-3 py-2 text-xs" aria-pressed={videoPlaying}
        onClick={() => { const next = !videoPlaying; if (next) selectDefault(); setBackgroundVideoPlaying(next, pathname); }}>
        Vidéos : {videoPlaying ? "pause" : "lecture"}
      </button>
    </div>
    <RotationDurationControl label="Durée des images de fond" durationMs={images.duration} onSave={saveImageSlideshowDuration} />
    <BackgroundVideoPicker labeled />
    {error && <p role="status" className="text-xs">{error}</p>}
  </section>;
}
