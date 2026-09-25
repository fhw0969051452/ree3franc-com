import { useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { Bot, Compass, Film, Home, Mail, Newspaper, Play, ShoppingBag, Trophy } from "lucide-react";

const FOOTER_MENU_VIDEOS = [
  "/footer-menu-drive-right.mp4",
  "/footer-menu-drive-background.mp4",
];
const FOOTER_BACKGROUND_VIDEO = "/footer-menu-new-background-2.mp4";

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

export const Footer = () => {
  const [footerVideoIndex, setFooterVideoIndex] = useState(0);
  const [floatingVideoPosition, setFloatingVideoPosition] = useState<{ left: number; top: number } | null>(null);
  const [isDraggingVideo, setIsDraggingVideo] = useState(false);

  const handleVideoPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    setFloatingVideoPosition({ left: rect.left, top: rect.top });
    setIsDraggingVideo(true);
  };

  const handleVideoPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingVideo) return;
    setFloatingVideoPosition((current) => ({
      left: (current?.left ?? event.clientX) + event.movementX,
      top: (current?.top ?? event.clientY) + event.movementY,
    }));
  };

  const handleVideoPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDraggingVideo(false);
  };

  return (
    <footer className="mt-24 px-4 pb-10 sm:px-6 lg:px-8">
      <div className="mx-auto mb-2 flex w-full max-w-6xl justify-end px-3 sm:px-5 lg:px-7">
        <span className="neon-rgb-text-mini text-[11px] font-bold" data-testid="footer-copyright">
          2026 ree3franc
        </span>
      </div>
      <div className={`relative mx-auto w-full max-w-6xl overflow-hidden ${footerPanel}`} data-testid="site-footer-shell">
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

          <div className="mt-7 flex justify-end pr-1 sm:pr-4" data-testid="footer-video-cluster">
            <div className="w-full max-w-[500px]">
              <div
                className={`glass3d-panel aspect-video w-[64%] overflow-hidden rounded-xl border border-white/30 bg-white/10 shadow-xl ${floatingVideoPosition ? "fixed z-[100]" : "ml-auto"} ${isDraggingVideo ? "cursor-grabbing" : "cursor-grab"}`}
                style={floatingVideoPosition ? { left: floatingVideoPosition.left, top: floatingVideoPosition.top, touchAction: "none" } : { touchAction: "none" }}
                onPointerDown={handleVideoPointerDown}
                onPointerMove={handleVideoPointerMove}
                onPointerUp={handleVideoPointerUp}
                title="Faire glisser la vidéo"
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
              </div>
            </div>
          </div>
        </div>

      </div>
    </footer>
  );
};
