import { createPortal } from "react-dom";
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { Bot, Compass, Film, GripVertical, Home, Mail, Newspaper, Play, ShoppingBag, Trophy } from "lucide-react";

const FOOTER_MENU_VIDEOS = [
  "/footer-menu-drive-right.mp4",
  "/footer-menu-drive-background.mp4",
  "/footer-menu-drive-third.mp4",
];
const FOOTER_BACKGROUND_VIDEO = "/footer-menu-new-background-4.mp4";

// Unique destinations — no duplicates between nav and content
const allDestinations = [
  { to: "/", label: "Accueil", icon: Home },
  { to: "/moments", label: "Moments Anime", icon: Film },
  { to: "/cinema", label: "Cinéma", icon: Play },
  { to: "/prochainement", label: "Prochainement", icon: Play },
  { to: "/selection", label: "Sélection", icon: Film },
  { to: "/studio-ia", label: "Studio IA", icon: Bot },
  { to: "/monde", label: "Monde", icon: Compass },
  { to: "/actus", label: "Actus", icon: Newspaper },
  { to: "/magasin", label: "Magasin", icon: ShoppingBag },
  { to: "/nous-ecrire", label: "Nous écrire", icon: Mail },
  { to: "/podium", label: "Podium", icon: Trophy },
];

const footerPanel =
  "theme-panel-surface rounded-[2rem]";
const FOOTER_VIDEO_POSITION_KEY = "ree3franc.footer-video.position.v1";

type FooterVideoPosition = { left: number; top: number };

const clampFooterVideoPosition = (position: FooterVideoPosition): FooterVideoPosition => {
  const width = Math.min(window.innerWidth * 0.8, 512);
  const height = width * 9 / 16;
  return {
    left: Math.min(Math.max(8, position.left), Math.max(8, window.innerWidth - width - 8)),
    top: Math.min(Math.max(8, position.top), Math.max(8, window.innerHeight - height - 8)),
  };
};

export const Footer = () => {
  const [footerVideoIndex, setFooterVideoIndex] = useState(0);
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

  useLayoutEffect(() => {
    if (floatingVideoPosition) return;
    const rect = inlineVideoRef.current?.getBoundingClientRect();
    if (rect) setFloatingVideoPosition({ left: rect.left, top: rect.top });
  }, [floatingVideoPosition]);

  useEffect(() => {
    const keepPanelVisible = () => setFloatingVideoPosition((position) =>
      position ? clampFooterVideoPosition(position) : position,
    );
    window.addEventListener("resize", keepPanelVisible);
    return () => window.removeEventListener("resize", keepPanelVisible);
  }, []);

  const handleVideoPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    const rect = (floatingVideoPosition ? event.currentTarget.parentElement : inlineVideoRef.current)?.getBoundingClientRect();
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
      }));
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
  }, [isDraggingVideo]);

  useEffect(() => {
    if (!floatingVideoPosition) return;
    try {
      localStorage.setItem(FOOTER_VIDEO_POSITION_KEY, JSON.stringify(floatingVideoPosition));
    } catch {
      // Position persistence is optional.
    }
  }, [floatingVideoPosition]);

  return (
    <footer className="mt-24 px-4 pb-10 sm:px-6 lg:px-8">
      <div className="mx-auto mb-2 flex w-full max-w-[1600px] justify-end px-3 sm:px-5 lg:px-7">
        <span className="neon-rgb-text-mini text-[11px] font-bold" data-testid="footer-copyright">
          2026 ree3franc
        </span>
      </div>
      <div className={`relative mx-auto min-h-[420px] w-full max-w-[1600px] overflow-hidden ${footerPanel}`} data-testid="site-footer-shell">
        <video
          className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center opacity-100"
          src={FOOTER_BACKGROUND_VIDEO}
          aria-hidden="true"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          data-testid="footer-backdrop-video"
        />
        <div className="pointer-events-none absolute inset-0 z-0 bg-[rgba(255,255,255,0.12)]" />
        <div className="pointer-events-none absolute inset-0 z-0 rounded-[2rem] shadow-[inset_0_0_0_10px_rgba(255,255,255,0.14),inset_0_0_26px_rgba(34,211,238,0.22)]" />
        <div className="relative z-10 border-b border-[var(--theme-border-soft)] px-5 py-8 sm:px-7 lg:px-8 lg:py-10">
          {/* Premium unified navigation hub — no duplicates */}
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {allDestinations.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="glass3d-btn group flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold transition-all hover:scale-[1.02]"
                  data-testid={`footer-nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white shadow-inner">
                    <item.icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="neon-rgb-text-mini text-[11px] font-bold">{item.label}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-10 flex justify-end pr-1 sm:pr-4" data-testid="footer-video-cluster">
            <div className="w-full max-w-[640px]">
              {!floatingVideoPosition && <div ref={inlineVideoRef} className="ml-auto aspect-video w-[80%]" aria-hidden="true" />}
            </div>
          </div>
        </div>

      </div>
      {typeof document !== "undefined" && createPortal(
        <div
          className={`glass3d-panel fixed z-[100] aspect-video w-[min(80vw,512px)] overflow-hidden rounded-xl border border-white/30 bg-white/10 shadow-xl ${floatingVideoPosition ? "" : "ml-auto"}`}
          style={floatingVideoPosition ? { left: floatingVideoPosition.left, top: floatingVideoPosition.top } : undefined}
          data-testid="footer-draggable-video"
        >
          <video
            className="h-full w-full bg-transparent object-contain object-center"
            key={FOOTER_MENU_VIDEOS[footerVideoIndex]}
            src={FOOTER_MENU_VIDEOS[footerVideoIndex]}
            autoPlay
            muted
            playsInline
            preload="auto"
            onEnded={() => setFooterVideoIndex((current) => (current + 1) % FOOTER_MENU_VIDEOS.length)}
            data-testid="footer-menu-video"
            data-bg-video
          />
          <button
            type="button"
            className={`absolute left-2 top-2 z-10 flex h-8 w-8 touch-none items-center justify-center rounded-md border border-white/35 bg-black/55 text-white shadow ${isDraggingVideo ? "cursor-grabbing" : "cursor-grab"}`}
            style={{ touchAction: "none" }}
            aria-label="Déplacer le panneau vidéo"
            title="Saisir pour déplacer le panneau"
            onPointerDown={handleVideoPointerDown}
            onDoubleClick={(event) => {
              event.stopPropagation();
              const rect = inlineVideoRef.current?.getBoundingClientRect();
              if (!rect) return;
              dragRef.current = null;
              setIsDraggingVideo(false);
              setFloatingVideoPosition({ left: rect.left, top: rect.top });
              try {
                localStorage.removeItem(FOOTER_VIDEO_POSITION_KEY);
              } catch {
                // Position persistence is optional.
              }
            }}
            data-testid="footer-video-drag-handle"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        </div>,
        document.body,
      )}
    </footer>
  );
};
