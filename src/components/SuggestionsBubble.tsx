import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { NavSuggestionsIndicator } from "@/components/NavSuggestionsIndicator";

export const SUGGESTIONS_TOGGLE_EVENT = "lovanet:toggle-suggestions";
export const SUGGESTIONS_STATE_EVENT = "lovanet:suggestions-state";

type Suggestion = { to: string; label: string; emoji: string };

const BASE: Suggestion[] = [
  { to: "/", label: "Central", emoji: "🏠" },
  { to: "/selection", label: "Sélection", emoji: "📺" },
  { to: "/cinema", label: "Cinéma", emoji: "🎬" },
  { to: "/moments", label: "^^=^^", emoji: "✨" },
  { to: "/chaines", label: "Nos chaînes", emoji: "📺" },
  { to: "/prochainement", label: "Bientôt -o- Nouveautés", emoji: "⏰" },
  { to: "/actus", label: "Actus", emoji: "📰" },
  { to: "/monde", label: "Monde", emoji: "🌍" },
  { to: "/magasin", label: "Magasin", emoji: "🛍️" },
  { to: "/podium", label: "Classement", emoji: "🏆" },
];

export function SuggestionsBubble() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onToggle = () => setOpen((o) => !o);
    window.addEventListener(SUGGESTIONS_TOGGLE_EVENT, onToggle);
    return () => window.removeEventListener(SUGGESTIONS_TOGGLE_EVENT, onToggle);
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(SUGGESTIONS_STATE_EVENT, { detail: { open } }));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const items = BASE.filter((s) => s.to !== pathname);

  return (
    <div ref={wrapRef} className="relative">
      <NavSuggestionsIndicator isActive={open} onClick={() => setOpen((o) => !o)} />

      {open && (
        <div className="dock-popup dock-popup-top absolute bottom-full left-0 mb-3 w-[280px] rounded-2xl border border-border bg-card/95 p-3 shadow-2xl backdrop-blur-xl animate-scale-in">
          <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            Accès rapide
          </p>
          <div className="grid grid-cols-3 gap-2">
            {items.map((s) => (
              <button
                key={s.to}
                type="button"
                onClick={() => {
                  navigate(s.to);
                  setOpen(false);
                }}
                className="flex min-h-[66px] flex-col items-center justify-center gap-1 rounded-xl border border-border/60 bg-background/60 px-1 py-2 text-center transition-colors hover:bg-accent"
              >
                <span className="text-lg">{s.emoji}</span>
                <span className="text-[10px] font-semibold leading-tight text-foreground">{s.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default SuggestionsBubble;
