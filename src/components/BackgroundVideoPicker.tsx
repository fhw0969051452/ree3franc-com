import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { Clapperboard, X, Check, Play, Pause, Globe2, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  BACKGROUND_VIDEOS,
  BACKGROUND_VIDEO_EVENT,
  getStoredBackgroundVideoId,
  setBackgroundVideoId,
  isBackgroundVideoPlaying,
  setBackgroundVideoPlaying,
  hasPageBackgroundVideo,
  clearPageBackgroundVideo,
} from "@/lib/backgroundVideos";

export const BackgroundVideoPicker = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const pathname = location?.pathname;
  const [scope, setScope] = useState<"page" | "site">(() =>
    hasPageBackgroundVideo(pathname) ? "page" : "site",
  );
  const [current, setCurrent] = useState(() => getStoredBackgroundVideoId(pathname));
  const [playing, setPlaying] = useState(() => isBackgroundVideoPlaying(pathname));

  useEffect(() => {
    const sync = () => {
      setCurrent(getStoredBackgroundVideoId(pathname));
      setPlaying(isBackgroundVideoPlaying(pathname));
    };
    sync();
    setScope(hasPageBackgroundVideo(pathname) ? "page" : "site");
    window.addEventListener(BACKGROUND_VIDEO_EVENT, sync as EventListener);
    return () => window.removeEventListener(BACKGROUND_VIDEO_EVENT, sync as EventListener);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const choose = (id: string) => {
    setBackgroundVideoId(id, scope, pathname);
    setCurrent(id);
  };

  const togglePlayback = () => {
    const next = !playing;
    setBackgroundVideoPlaying(next, pathname);
    setPlaying(next);
  };

  const applyScope = (next: "page" | "site") => {
    setScope(next);
    if (next === "site") clearPageBackgroundVideo(pathname);
    else setBackgroundVideoId(current, "page", pathname);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="nav-theme-chip inline-flex h-11 w-11 items-center justify-center rounded-full"
        aria-label="Choisir la vidéo de fond"
        title="Choisir la vidéo de fond"
        data-testid="background-video-toggle"
      >
        <Clapperboard className="h-4 w-4" />
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 p-4 sm:items-center"
            onClick={() => setOpen(false)}
            data-testid="background-video-carousel"
          >
            <div
              className="w-full max-w-4xl rounded-3xl border border-emerald-400/30 bg-[rgba(6,20,16,0.92)] p-5 shadow-[0_0_60px_rgba(0,255,157,0.18)] backdrop-blur-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <p className="font-orbitron text-sm uppercase tracking-[0.2em] text-emerald-200">
                  Vidéo de fond
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="nav-theme-chip inline-flex h-9 w-9 items-center justify-center rounded-full"
                  aria-label="Fermer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mb-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlayback}
                  className="nav-theme-chip inline-flex items-center gap-2 rounded-full px-4 py-2 font-orbitron text-[0.65rem] uppercase tracking-[0.14em]"
                  data-testid="background-video-playback"
                  aria-pressed={!playing}
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {playing ? "Pause" : "Lecture"}
                </button>

                <button
                  type="button"
                  onClick={() => applyScope("page")}
                  className={cn(
                    "nav-theme-chip inline-flex items-center gap-2 rounded-full px-4 py-2 font-orbitron text-[0.65rem] uppercase tracking-[0.14em]",
                    scope === "page" && "ring-1 ring-emerald-400",
                  )}
                  data-testid="background-video-scope-page"
                  aria-pressed={scope === "page"}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Cette page
                </button>

                <button
                  type="button"
                  onClick={() => applyScope("site")}
                  className={cn(
                    "nav-theme-chip inline-flex items-center gap-2 rounded-full px-4 py-2 font-orbitron text-[0.65rem] uppercase tracking-[0.14em]",
                    scope === "site" && "ring-1 ring-emerald-400",
                  )}
                  data-testid="background-video-scope-site"
                  aria-pressed={scope === "site"}
                >
                  <Globe2 className="h-3.5 w-3.5" />
                  Tout le site
                </button>
              </div>

              <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
                {BACKGROUND_VIDEOS.map((video) => {
                  const active = video.id === current;
                  return (
                    <button
                      key={video.id}
                      type="button"
                      onClick={() => choose(video.id)}
                      className={cn(
                        "group relative w-56 shrink-0 snap-start overflow-hidden rounded-2xl border transition",
                        active
                          ? "border-emerald-400 shadow-[0_0_25px_rgba(0,255,157,0.35)]"
                          : "border-white/15 hover:border-emerald-300/60",
                      )}
                      data-testid={`background-video-option-${video.id}`}
                      aria-pressed={active}
                    >
                      {video.mediaType === "image" ? (
                        <img src={video.url} className="aspect-video w-full object-cover" alt="" />
                      ) : (
                        <video
                          src={video.url}
                          className="aspect-video w-full object-cover"
                          muted
                          loop
                          playsInline
                          autoPlay
                          preload="metadata"
                        />
                      )}
                      <span className="flex items-center justify-between gap-2 px-3 py-2 text-left font-orbitron text-[0.65rem] uppercase tracking-[0.14em] text-emerald-100">
                        {video.label}
                        {active && <Check className="h-3.5 w-3.5 text-emerald-300" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};

export default BackgroundVideoPicker;
