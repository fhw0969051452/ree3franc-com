import { useEffect, useRef, useState } from "react";
import { ChevronRight, X } from "lucide-react";
import { LoginForm } from "@/pages/Login";
import "@/pages/Login.css";
import { LOGIN_BRAND_POSTER_URL, LOGIN_BRAND_VIDEO_URL } from "@/lib/loginMedia";

export const LOGIN_SIDE_VIDEO_URL = LOGIN_BRAND_VIDEO_URL;

/** Panneau de compte au bord gauche, ouvert/fermé par un chevron. */
export function LoginSidePanel({ standalone = false }: { standalone?: boolean }) {
  const [open, setOpen] = useState(standalone);
  const closeTimer = useRef<number>();

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("open-login-panel", onOpen);
    if (/\/login\/?$/.test(window.location.pathname)) setOpen(true);
    return () => window.removeEventListener("open-login-panel", onOpen);
  }, []);

  // Fermeture automatique quand la souris quitte le panneau un moment.
  const scheduleClose = () => {
    if (standalone) return;
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      const active = document.activeElement;
      if (active && active.closest?.("[data-login-panel]")) return;
      setOpen(false);
    }, 2500);
  };
  const cancelClose = () => window.clearTimeout(closeTimer.current);

  return (
    <div data-login-panel onMouseLeave={scheduleClose} onMouseEnter={cancelClose}>
      <aside
        aria-hidden={!open}
        className={standalone ? "login-side-panel-glass relative mx-auto w-full max-w-2xl rounded-[2rem] border px-7 py-8 sm:px-12 sm:py-12" : `login-side-panel-glass fixed left-0 top-0 z-[80] h-full w-[min(88vw,340px)] overflow-y-auto border-r px-6 py-16 shadow-2xl transition-transform duration-200 ease-out ${open ? "translate-x-0" : "-translate-x-full"}`}
        data-standalone={standalone ? "true" : undefined}
        data-testid="login-side-panel"
      >
        {!standalone && <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Fermer"
          className="login-side-panel-close absolute right-3 top-3 rounded-full p-2"
        >
          <X className="h-4 w-4" />
        </button>}
        {open && !standalone && (
          <div className="login-side-panel-media" role="group" aria-label="Vidéo de présentation de l’espace membre">
            <div className="login-side-panel-video-frame">
              <video
                src={LOGIN_SIDE_VIDEO_URL}
                poster={LOGIN_BRAND_POSTER_URL}
                className="login-side-panel-video"
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                aria-label="Logo et marque GTGWHTE en mouvement"
                data-testid="login-side-panel-video"
              />
            </div>
          </div>
        )}
        <LoginForm />
      </aside>
      {!standalone && <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Fermer le panneau de compte" : "Ouvrir le panneau de compte"}
        data-testid="login-side-panel-toggle"
        className={`login-side-panel-toggle fixed top-1/2 z-[81] -translate-y-1/2 rounded-r-xl border border-l-0 px-1 py-4 transition-[left] duration-200 ${open ? "left-[min(88vw,340px)]" : "left-0"}`}
      >
        <ChevronRight className={`h-4 w-4 text-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>}
    </div>
  );
}
