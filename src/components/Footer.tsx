import { createPortal } from "react-dom";
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowDownToLine, Bot, Compass, Film, Home, Mail, Newspaper, Play, ShoppingBag, Trophy, HeartHandshake, Video, X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import type { UiKey } from "@/lib/uiI18n";
import {
  FOOTER_BANNER_EVENT,
  FOOTER_BANNER_SIZE_KEY,
  getFooterBannerSize,
  isBannerMenuRevealed,
  isDragDismissEnabled,
  setBannerMenuRevealed,
  type FooterBannerSize,
} from "@/lib/footerBannerPrefs";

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

const FOOTER_VIDEO_POSITION_KEY = "ree3franc.footer-video.position.v2";
const FOOTER_VIDEO_DISMISSED_KEY = "ree3franc.footer-video.dismissed.v1";
const FOOTER_BANNER_DEFAULT_KEY = "ree3franc.footer-banner.floating-v2";

type FooterVideoPosition = { left: number; top: number };
const FOOTER_VIDEO_WIDTH: Record<FooterBannerSize, number> = { normal: 1200, compact: 640 };

const footerVideoBox = (size: FooterBannerSize) => {
  const width = Math.min(window.innerWidth * (size === "compact" ? 0.86 : 0.94), FOOTER_VIDEO_WIDTH[size]);
  return { width, height: (width * 9) / 16 };
};

const widthExpression = (size: FooterBannerSize) =>
  `min(${size === "compact" ? "86vw" : "94vw"}, ${FOOTER_VIDEO_WIDTH[size]}px)`;

const clampFooterVideoPosition = (
  position: FooterVideoPosition,
  size: FooterBannerSize,
  extra = 0,
): FooterVideoPosition => {
  const { width, height } = footerVideoBox(size);
  const total = height + extra;
  return {
    left: Math.min(Math.max(8, position.left), Math.max(8, window.innerWidth - width - 8)),
    top: Math.min(Math.max(8, position.top), Math.max(8, window.innerHeight - total - 8)),
  };
};

// Course du doigt vers le bas (fraction de la hauteur) avant que le relâchement retire la bannière.
const DRAG_DISMISS_RATIO = 0.45;
const DRAG_DISMISS_ARM = 0.5;
const MENU_REVEAL_ARM = 0.5;

export const Footer = () => {
  const { t, locale } = useLocale();
  const destinations = ALL_DESTINATIONS.map(d => ({ ...d, label: t(d.key) }));

  const [isVideoCompact, setIsVideoCompact] = useState(() => getFooterBannerSize() === "compact");
  const [dragDismiss, setDragDismiss] = useState(() => isDragDismissEnabled());
  const [menuRevealed, setMenuRevealed] = useState(() => isBannerMenuRevealed());
  const [pullExtra, setPullExtra] = useState<number | null>(null);
  const [gridHeight, setGridHeight] = useState(0);
  const [dismissProgress, setDismissProgress] = useState(0);
  const [isVideoDismissed, setIsVideoDismissed] = useState(() => {
    try {
      if (localStorage.getItem(FOOTER_BANNER_DEFAULT_KEY) !== "1") {
        localStorage.setItem(FOOTER_BANNER_DEFAULT_KEY, "1");
        localStorage.setItem(FOOTER_VIDEO_DISMISSED_KEY, "0");
        localStorage.setItem(FOOTER_BANNER_SIZE_KEY, "normal");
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
      return saved ? clampFooterVideoPosition(JSON.parse(saved) as FooterVideoPosition, getFooterBannerSize()) : null;
    } catch {
      return null;
    }
  });
  const [isDraggingVideo, setIsDraggingVideo] = useState(false);
  const [isEdgePulling, setIsEdgePulling] = useState(false);
  const dragRef = useRef<{
    offsetX: number; offsetY: number; pointerX: number; pointerY: number;
    startY: number; size: FooterBannerSize; extra: number; atBottom: boolean;
  } | null>(null);
  const edgeRef = useRef<{ startY: number; startExtra: number; startTop: number; size: FooterBannerSize } | null>(null);
  const dismissProgressRef = useRef(0);
  const dragDismissRef = useRef(dragDismiss);
  const menuRevealedRef = useRef(menuRevealed);
  const pullExtraRef = useRef<number | null>(null);
  const gridHeightRef = useRef(0);
  const navRef = useRef<HTMLElement>(null);
  const inlineVideoRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const size: FooterBannerSize = isVideoCompact ? "compact" : "normal";
  const extra = pullExtra ?? (menuRevealed ? gridHeight : 0);

  dismissProgressRef.current = dismissProgress;
  dragDismissRef.current = dragDismiss;
  menuRevealedRef.current = menuRevealed;
  pullExtraRef.current = pullExtra;
  gridHeightRef.current = gridHeight;

  // Le panneau « Fonds et défilement » peut changer la taille ou le mode de retrait.
  useEffect(() => {
    const sync = () => {
      setIsVideoCompact(getFooterBannerSize() === "compact");
      setDragDismiss(isDragDismissEnabled());
      setMenuRevealed(isBannerMenuRevealed());
    };
    window.addEventListener(FOOTER_BANNER_EVENT, sync as EventListener);
    return () => window.removeEventListener(FOOTER_BANNER_EVENT, sync as EventListener);
  }, []);

  // Hauteur réelle du menu, mesurée une fois les libellés localisés.
  useLayoutEffect(() => {
    const measure = () => setGridHeight(Math.round(navRef.current?.offsetHeight ?? 0));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [locale]);

  useLayoutEffect(() => {
    if (floatingVideoPosition) return;
    // Position par défaut : centrée horizontalement, en bas de l'écran.
    const { width, height } = footerVideoBox(size);
    setFloatingVideoPosition({
      left: Math.max(8, (window.innerWidth - width) / 2),
      top: Math.max(8, window.innerHeight - height - 24),
    });
  }, [floatingVideoPosition, size]);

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
      position ? clampFooterVideoPosition(position, getFooterBannerSize(), pullExtraRef.current ?? (menuRevealedRef.current ? gridHeightRef.current : 0)) : position,
    );
    window.addEventListener("resize", keepPanelVisible);
    return () => window.removeEventListener("resize", keepPanelVisible);
  }, []);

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
    const { height } = footerVideoBox(size);
    const maxTop = Math.max(8, window.innerHeight - (height + extra) - 8);
    dragRef.current = {
      offsetX: pointerX - rect.left,
      offsetY: pointerY - rect.top,
      pointerX,
      pointerY,
      startY: pointerY,
      size,
      extra,
      atBottom: rect.top >= maxTop - 6,
    };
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
      const { width, height } = footerVideoBox(offset.size);
      const maxTop = Math.max(8, window.innerHeight - (height + offset.extra) - 8);
      const left = Math.min(Math.max(8, offset.pointerX - offset.offsetX), Math.max(8, window.innerWidth - width - 8));
      let top = offset.pointerY - offset.offsetY;
      let progress = 0;
      if (dragDismissRef.current && offset.atBottom) {
        // Le panneau est posé en bas de l'écran : le tirer vers le bas le retire.
        const travel = offset.pointerY - offset.startY;
        if (travel > 0) {
          progress = Math.min(1, travel / Math.max(64, height * DRAG_DISMISS_RATIO));
          top = maxTop;
        }
      }
      dismissProgressRef.current = progress;
      setDismissProgress(progress);
      setFloatingVideoPosition(clampFooterVideoPosition({ left, top }, offset.size, offset.extra));
    };
    const finish = () => {
      dragRef.current = null;
      setIsDraggingVideo(false);
      const armed = dragDismissRef.current && dismissProgressRef.current >= DRAG_DISMISS_ARM;
      dismissProgressRef.current = 0;
      setDismissProgress(0);
      if (armed) {
        setIsVideoDismissed(true);
        try {
          localStorage.setItem(FOOTER_VIDEO_DISMISSED_KEY, "1");
        } catch {
          // Retrait persistant facultatif.
        }
        return;
      }
      setFloatingVideoPosition((position) => (position
        ? clampFooterVideoPosition(position, getFooterBannerSize(), pullExtraRef.current ?? (menuRevealedRef.current ? gridHeightRef.current : 0))
        : position));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
  }, [isDraggingVideo]);

  // Étirer le bord supérieur fait apparaître le menu des rubriques.
  const handleEdgePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const panel = event.currentTarget.closest('[data-testid="footer-draggable-video"]') as HTMLElement | null;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    const pointerY = Number.isFinite(event.clientY) ? event.clientY : rect.top;
    edgeRef.current = {
      startY: pointerY,
      startExtra: menuRevealedRef.current ? gridHeightRef.current : 0,
      startTop: rect.top,
      size,
    };
    setIsEdgePulling(true);
  };

  useEffect(() => {
    if (!isEdgePulling) return;
    const move = (event: globalThis.PointerEvent) => {
      const edge = edgeRef.current;
      const max = gridHeightRef.current;
      if (!edge || max <= 0) return;
      const pointerY = Number.isFinite(event.clientY) ? event.clientY : edge.startY;
      const next = Math.min(max, Math.max(0, edge.startExtra + (edge.startY - pointerY)));
      pullExtraRef.current = next;
      setPullExtra(next);
      setFloatingVideoPosition((position) => (position ? {
        ...position,
        top: Math.max(8, edge.startTop - (next - edge.startExtra)),
      } : position));
    };
    const finish = () => {
      const max = gridHeightRef.current;
      const next = pullExtraRef.current ?? 0;
      edgeRef.current = null;
      setIsEdgePulling(false);
      pullExtraRef.current = null;
      setPullExtra(null);
      const reveal = max > 0 && next >= max * MENU_REVEAL_ARM;
      setBannerMenuRevealed(reveal);
      setMenuRevealed(reveal);
      setFloatingVideoPosition((position) => (position
        ? clampFooterVideoPosition(position, getFooterBannerSize(), reveal ? max : 0)
        : position));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
  }, [isEdgePulling]);

  useEffect(() => {
    if (!floatingVideoPosition) return;
    try {
      localStorage.setItem(FOOTER_VIDEO_POSITION_KEY, JSON.stringify(floatingVideoPosition));
    } catch {
      // Position persistence is optional.
    }
  }, [floatingVideoPosition]);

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

  const showDismissHint = dragDismiss && !isVideoDismissed && dismissProgress > 0.05;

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
      {showDismissHint && typeof document !== "undefined" && createPortal(
        <div className="pointer-events-none fixed inset-x-0 bottom-3 z-[110] flex justify-center" data-testid="footer-video-dismiss-hint">
          <span
            className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-black/75 px-4 py-2 text-xs font-bold text-white shadow-xl"
            style={{ opacity: 0.4 + dismissProgress * 0.6 }}
          >
            <ArrowDownToLine className="h-4 w-4" />
            {t("dragToClose")}
          </span>
        </div>,
        document.body,
      )}
      {typeof document !== "undefined" && createPortal(
        <div
          className={`glass3d-panel fixed z-[100] rounded-2xl border border-white/30 bg-white/10 shadow-2xl transition-[opacity,transform] duration-150 ${isDraggingVideo ? "cursor-grabbing" : "cursor-grab"} ${isVideoDismissed ? "pointer-events-none scale-95 opacity-0" : "opacity-100"}`}
          style={{
            width: widthExpression(size),
            height: `calc(${widthExpression(size)} * 9 / 16 + ${extra}px)`,
            touchAction: "none",
            ...(dismissProgress > 0 ? { opacity: 1 - dismissProgress * 0.6, borderColor: dismissProgress >= DRAG_DISMISS_ARM ? "rgba(248,113,113,0.85)" : undefined } : {}),
            ...(floatingVideoPosition ? { left: floatingVideoPosition.left, top: floatingVideoPosition.top } : {}),
          }}
          onPointerDown={handleVideoPointerDown}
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
            <div className="absolute inset-x-0 top-0 z-[2] p-3 sm:p-5">
              <div className="mb-2 flex justify-end pr-12 sm:pr-14">
                <span className="text-[10px] font-bold sm:text-xs" style={{ color: "#22d3ee", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }} data-testid="footer-copyright">{t("bannerTitle")}</span>
              </div>
              <div
                className="overflow-hidden"
                style={{
                  maxHeight: extra,
                  opacity: extra > 6 ? 1 : 0,
                  transition: isEdgePulling ? "none" : "max-height 160ms ease-out, opacity 160ms ease-out",
                }}
                data-testid="footer-banner-menu"
              >
                <nav
                  ref={navRef}
                  className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-6"
                  aria-label={t("bannerTitle")}
                >
                  {destinations.map((item) => (
                    <Link key={item.to} to={item.to} className="glass3d-btn flex min-h-9 items-center gap-2 rounded-xl px-2 py-1.5 text-[10px] font-bold sm:min-h-10 sm:px-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white"><item.icon className="h-3.5 w-3.5" /></span>
                      <span className="truncate" style={{ color: RUBRIC_TEXT_COLORS[item.to] ?? "#e2e8f0", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>{item.label}</span>
                    </Link>
                  ))}
                </nav>
              </div>
            </div>
          </div>
          <div
            className="absolute left-1/2 top-0 z-[3] flex h-5 w-44 -translate-x-1/2 cursor-ns-resize items-center justify-center"
            style={{ touchAction: "none" }}
            onPointerDown={handleEdgePointerDown}
            title={t("moveBanner")}
            data-testid="footer-banner-edge"
          >
            <span className="h-1.5 w-24 rounded-full bg-white/45" />
          </div>
          <div className="absolute right-2 top-2 z-10 flex gap-1.5">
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
