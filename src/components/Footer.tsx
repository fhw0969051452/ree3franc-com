import { createPortal } from "react-dom";
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { Bot, Compass, Film, Home, Mail, Maximize2, Minimize2, Move, Newspaper, Play, ShoppingBag, Trophy, HeartHandshake, Video, X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import type { UiKey } from "@/lib/uiI18n";

const FOOTER_BACKGROUND_IMAGE = "/footer-banner-background.jpg";
const FOOTER_BACKGROUND_VIDEO = "/footer-banner-background.webm";

const ALL_DESTINATIONS = [
  { to: "/", key: "central", icon: Home }, { to: "/moments", key: "moments", icon: Film },
  { to: "/cinema", key: "cinema", icon: Play }, { to: "/prochainement", key: "upcoming", icon: Play },
  { to: "/selection", key: "selection", icon: Film }, { to: "/studio-ia", key: "studio", icon: Bot },
  { to: "/monde", key: "world", icon: Compass }, { to: "/actus", key: "news", icon: Newspaper },
  { to: "/magasin", key: "shop", icon: ShoppingBag }, { to: "/nous-ecrire", key: "contact", icon: Mail },
  { to: "/podium", key: "podium", icon: Trophy }, { to: "/support", key: "support", icon: HeartHandshake },
] satisfies Array<{ to: string; key: UiKey; icon: typeof Home }>;

// Static per-rubric font colours (like platform pills), never animated.
const RUBRIC_TEXT_COLORS: Record<string, string> = {
  "/": "#4ade80", "/moments": "#f472b6", "/cinema": "#f87171", "/prochainement": "#fb923c",
  "/selection": "#a78bfa", "/studio-ia": "#22d3ee", "/monde": "#38bdf8", "/actus": "#facc15",
  "/magasin": "#34d399", "/nous-ecrire": "#e879f9", "/podium": "#fbbf24", "/support": "#f9a8d4",
};

const footerPanel = "theme-panel-surface rounded-[2rem]";
const FOOTER_VIDEO_POSITION_KEY = "ree3franc.footer-video.position.v2";
const FOOTER_VIDEO_SIZE_KEY = "ree3franc.footer-video.size.v1";
const FOOTER_VIDEO_DISMISSED_KEY = "ree3franc.footer-video.dismissed.v1";
const FOOTER_BANNER_DEFAULT_KEY = "ree3franc.footer-banner.floating-v2";

type FooterVideoPosition = { left: number; top: number };
const FOOTER_VIDEO_WIDTH: { normal: number; compact: number } = { normal: 1200, compact: 340 };

const clampFooterVideoPosition = (position: FooterVideoPosition, widthPx = FOOTER_VIDEO_WIDTH.normal): FooterVideoPosition => {
  const width = Math.min(window.innerWidth * (widthPx === FOOTER_VIDEO_WIDTH.compact ? 0.72 : 0.94), widthPx);
  const height = width * 9 / 16;
  return {
    left: Math.min(Math.max(8, position.left), Math.max(8, window.innerWidth - width - 8)),
    top: Math.min(Math.max(8, position.top), Math.max(8, window.innerHeight - height - 8)),
  };
};

export const Footer = () => {
  const { t } = useLocale();
  const destinations = ALL_DESTINATIONS.map(d => ({ ...d, label: t(d.key) }));

  const [isVideoCompact, setIsVideoCompact] = useState(() => {
    try {
      return localStorage.getItem(FOOTER_VIDEO_SIZE_KEY) === "compact";
    } catch {
      return false;
    }
  });
  const [isVideoDismissed, setIsVideoDismissed] = useState(() => {
    try {
      if (localStorage.getItem(FOOTER_BANNER_DEFAULT_KEY) !== "1") {
        localStorage.setItem(FOOTER_BANNER_DEFAULT_KEY, "1");
        localStorage.setItem(FOOTER_VIDEO_DISMISSED_KEY, "0");
        localStorage.setItem(FOOTER_VIDEO_SIZE_KEY, "normal");
        return false;
      }
      return localStorage.getItem(FOOTER_VIDEO_DISMISSED_KEY) === "1";
    } catch {
      return true;
    }
  });
  const [floatingVideoPosition, setFloatingVideoPosition] = useState<FooterVideoPosition | null>(() => {
    try {
      const saved = localStorage.getItem(FOOTER_VIDEO_POSITION_KEY);
      return saved ? clampFooterVideoPosition(JSON.parse(saved) as FooterVideoPosition) : null;
    } catch {
      return null;
    }
  });
  const [isDraggingVideo, setIsDraggingVideo] = useState(false);
  const dragRef = useRef<{ offsetX: number; offsetY: number; pointerX: number; pointerY: number } | null>(null);
  const inlineVideoRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoWidthPx = FOOTER_VIDEO_WIDTH[isVideoCompact ? "compact" : "normal"];

  useLayoutEffect(() => {
    if (floatingVideoPosition) return;
    // Position par défaut : centrée horizontalement, en bas de l'écran.
    const width = Math.min(window.innerWidth * (isVideoCompact ? 0.72 : 0.94), videoWidthPx);
    const height = width * 9 / 16;
    setFloatingVideoPosition({
      left: Math.max(8, (window.innerWidth - width) / 2),
      top: Math.max(8, window.innerHeight - height - 24),
    });
  }, [floatingVideoPosition, videoWidthPx, isVideoCompact]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const safePlay = () => {
      if (navigator.userAgent.toLowerCase().includes("jsdom")) return;
      const attempt = video.play();
      if (attempt && typeof attempt.catch === "function") void attempt.catch(() => undefined);
    };
    video.muted = true;
    safePlay();
    const keepPlaying = () => {
      if (!document.hidden) safePlay();
    };
    video.addEventListener("canplay", keepPlaying);
    video.addEventListener("pause", keepPlaying);
    document.addEventListener("visibilitychange", keepPlaying);
    return () => {
      video.removeEventListener("canplay", keepPlaying);
      video.removeEventListener("pause", keepPlaying);
      document.removeEventListener("visibilitychange", keepPlaying);
    };
  }, []);

  useEffect(() => {
    const keepPanelVisible = () => setFloatingVideoPosition((position) =>
      position ? clampFooterVideoPosition(position, videoWidthPx) : position,
    );
    window.addEventListener("resize", keepPanelVisible);
    return () => window.removeEventListener("resize", keepPanelVisible);
  }, [videoWidthPx]);

  const handleVideoPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // Le panneau se déplace en le saisissant par ses bords ou son fond :
    // les liens et boutons gardent leur comportement normal.
    const target = event.target as Element | null;
    if (target?.closest("a, button, input, select, textarea")) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect) return;
    const pointerX = Number.isFinite(event.clientX) ? event.clientX : rect.left;
    const pointerY = Number.isFinite(event.clientY) ? event.clientY : rect.top;
    dragRef.current = { offsetX: pointerX - rect.left, offsetY: pointerY - rect.top, pointerX, pointerY };
    setFloatingVideoPosition((position) => position ?? { left: rect.left, top: rect.top });
    setIsDraggingVideo(true);
  };

  useEffect(() => {
    if (!isDraggingVideo) return;
    const move = (event: globalThis.PointerEvent) => {
      const offset = dragRef.current;
      if (!offset) return;
      offset.pointerX = Number.isFinite(event.clientX) ? event.clientX : offset.pointerX;
      offset.pointerY = Number.isFinite(event.clientY) ? event.clientY : offset.pointerY;
      setFloatingVideoPosition(clampFooterVideoPosition({
        left: offset.pointerX - offset.offsetX,
        top: offset.pointerY - offset.offsetY,
      }, videoWidthPx));
    };
    const finish = () => {
      dragRef.current = null;
      setIsDraggingVideo(false);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
  }, [isDraggingVideo, videoWidthPx]);

  useEffect(() => {
    if (!floatingVideoPosition) return;
    try {
      localStorage.setItem(FOOTER_VIDEO_POSITION_KEY, JSON.stringify(floatingVideoPosition));
    } catch {
      // Position persistence is optional.
    }
  }, [floatingVideoPosition]);

  const toggleVideoCompact = () => {
    setIsVideoCompact((current) => {
      const next = !current;
      try {
        localStorage.setItem(FOOTER_VIDEO_SIZE_KEY, next ? "compact" : "normal");
      } catch {
        // Size persistence is optional.
      }
      setFloatingVideoPosition((position) => (position ? clampFooterVideoPosition(position, FOOTER_VIDEO_WIDTH[next ? "compact" : "normal"]) : position));
      return next;
    });
  };

  const dismissVideo = () => {
    setIsVideoDismissed(true);
    try {
      localStorage.setItem(FOOTER_VIDEO_DISMISSED_KEY, "1");
    } catch {
      // Dismissal persistence is optional.
    }
  };

  const restoreVideo = () => {
    setIsVideoDismissed(false);
    try {
      localStorage.setItem(FOOTER_VIDEO_DISMISSED_KEY, "0");
    } catch {
      // Dismissal persistence is optional.
    }
  };

  return (
    <footer className="mt-24 h-20 px-4 pb-10 sm:px-6 lg:px-8" data-testid="site-footer-shell">
      <div ref={inlineVideoRef} className="ml-auto h-1 w-1" aria-hidden="true" />
      {isVideoDismissed && typeof document !== "undefined" && createPortal(
        <button
          type="button"
          onClick={restoreVideo}
          className="glass3d-panel fixed bottom-4 right-4 z-[100] flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white shadow-xl"
          aria-label={t("openBanner")}
          title={t("openBanner")}
          data-testid="footer-video-restore"
        >
          <Video className="h-4 w-4" />
        </button>,
        document.body,
      )}
      {typeof document !== "undefined" && createPortal(
        <div
          className={`glass3d-panel fixed z-[100] aspect-video rounded-2xl border border-white/30 bg-white/10 shadow-2xl transition-[opacity,transform] duration-150 ${isVideoDismissed ? "pointer-events-none scale-95 opacity-0" : "opacity-100"}`}
          style={{
            width: `min(${isVideoCompact ? "72vw" : "94vw"}, ${videoWidthPx}px)`,
            ...(floatingVideoPosition ? { left: floatingVideoPosition.left, top: floatingVideoPosition.top } : {}),
          }}
          data-testid="footer-draggable-video"
        >
          <div className="absolute inset-0 overflow-hidden rounded-2xl">
            <video
              ref={videoRef}
              className="absolute inset-0 h-full w-full object-cover object-center"
              src={FOOTER_BACKGROUND_VIDEO}
              poster={FOOTER_BACKGROUND_IMAGE}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              data-bg-video
              aria-label={t("bannerTitle")}
              data-testid="footer-menu-video"
            />
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(3,12,18,0.52),rgba(3,12,18,0.08)_50%,rgba(3,12,18,0.36))]" />
            <div className="absolute inset-x-0 top-0 z-[2] p-3 sm:p-5">
              <div className="mb-2 flex justify-end pr-24 sm:pr-28">
                <span className="text-[10px] font-bold sm:text-xs" style={{ color: "#22d3ee", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }} data-testid="footer-copyright">{t("bannerTitle")}</span>
              </div>
              {!isVideoCompact && (
                <nav className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-6" aria-label={t("bannerTitle")}>
                  {destinations.map((item) => (
                    <Link key={item.to} to={item.to} className="glass3d-btn flex min-h-9 items-center gap-2 rounded-xl px-2 py-1.5 text-[10px] font-bold sm:min-h-10 sm:px-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white"><item.icon className="h-3.5 w-3.5" /></span>
                      <span className="truncate" style={{ color: RUBRIC_TEXT_COLORS[item.to] ?? "#e2e8f0", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>{item.label}</span>
                    </Link>
                  ))}
                </nav>
              )}
            </div>
          </div>
          <button
            type="button"
            className={`footer-glass-icon absolute -right-12 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 touch-none items-center justify-center rounded-xl ${isDraggingVideo ? "cursor-grabbing" : "cursor-grab"}`}
            style={{ touchAction: "none" }}
             aria-label={t("moveBanner")}
             title={t("moveBanner")}
            onPointerDown={handleVideoPointerDown}
             data-testid="footer-video-drag-handle"
          >
            <Move className="h-4 w-4" />
          </button>
          <div className="absolute right-2 top-2 z-10 flex gap-1.5">
            <button
              type="button"
              onClick={toggleVideoCompact}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-white/35 bg-black/55 text-white shadow"
              aria-label={isVideoCompact ? t("growBanner") : t("shrinkBanner")}
              title={isVideoCompact ? t("growBanner") : t("shrinkBanner")}
              data-testid="footer-video-resize"
            >
              {isVideoCompact ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={dismissVideo}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-white/35 bg-black/55 text-white shadow"
              aria-label={t("closeBanner")}
              title={t("closeBanner")}
              data-testid="footer-video-dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>,
        document.body,
      )}
    </footer>
  );
};
