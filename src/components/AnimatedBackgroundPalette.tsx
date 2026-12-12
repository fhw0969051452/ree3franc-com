import { useEffect, useState } from "react";
import { Check, Sparkles } from "lucide-react";
import {
  ANIMATED_BACKGROUNDS,
  ANIMATED_BACKGROUND_EVENT,
  getAnimatedBackgroundId,
  setAnimatedBackground,
} from "@/lib/animatedBackgrounds";

const previewBackground = (preset: (typeof ANIMATED_BACKGROUNDS)[number]) => {
  const { backgroundHex, primaryHex, accentHex, tertiaryHex } = preset.theme;
  const glow = (color: string) => `color-mix(in srgb, ${color} 68%, transparent)`;

  switch (preset.style) {
    case "liquid":
      return `radial-gradient(ellipse at 20% 25%, ${glow(primaryHex)}, transparent 55%), radial-gradient(ellipse at 82% 72%, ${glow(accentHex)}, transparent 58%), radial-gradient(ellipse at 55% 8%, ${glow(tertiaryHex)}, transparent 52%), linear-gradient(135deg, ${backgroundHex}, ${accentHex})`;
    case "prism":
      return `conic-gradient(from 25deg at 50% 50%, ${glow(primaryHex)}, ${glow(accentHex)}, ${glow(tertiaryHex)}, ${glow(primaryHex)}), linear-gradient(135deg, ${backgroundHex}, ${accentHex})`;
    case "halo":
      return `radial-gradient(ellipse at 50% 50%, ${glow(primaryHex)}, transparent 35%), radial-gradient(ellipse at 18% 18%, ${glow(accentHex)}, transparent 50%), radial-gradient(ellipse at 82% 82%, ${glow(tertiaryHex)}, transparent 52%), linear-gradient(135deg, ${backgroundHex}, ${accentHex})`;
    case "silk":
      return `linear-gradient(125deg, ${backgroundHex} 5%, ${glow(primaryHex)} 34%, ${glow(accentHex)} 62%, ${glow(tertiaryHex)} 82%, ${backgroundHex})`;
    default:
      return `radial-gradient(ellipse at 16% 28%, ${glow(primaryHex)}, transparent 58%), radial-gradient(ellipse at 85% 72%, ${glow(accentHex)}, transparent 58%), linear-gradient(145deg, ${backgroundHex}, ${tertiaryHex})`;
  }
};

export function AnimatedBackgroundPalette() {
  const [selected, setSelected] = useState(getAnimatedBackgroundId);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const sync = () => setSelected(getAnimatedBackgroundId());
    window.addEventListener(ANIMATED_BACKGROUND_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ANIMATED_BACKGROUND_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const choose = (id: string | null) => {
    const saved = setAnimatedBackground(id);
    setSelected(id);
    setNotice(saved ? "" : "Le fond est appliqué, mais le navigateur n’a pas pu mémoriser ce choix.");
  };

  return (
    <section className="animated-background-palette mb-4 rounded-2xl border border-white/15 p-3" data-testid="animated-background-palette">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="mr-auto">
          <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em]">
            <Sparkles className="h-3.5 w-3.5" />
            Fonds animés · {ANIMATED_BACKGROUNDS.length}
          </p>
          <p className="mt-1 text-[0.65rem] opacity-75">Aurore, liquide, prisme, halo et soie — dégradés CSS nets, sans décodage vidéo.</p>
        </div>
        <button
          type="button"
          className="nav-theme-chip rounded-full px-3 py-2 text-xs"
          aria-pressed={selected === null}
          onClick={() => choose(null)}
          data-testid="animated-background-disable"
        >
          Désactivé
        </button>
      </div>
      <div className="animated-background-grid" role="group" aria-label="Choisir un fond animé">
        {ANIMATED_BACKGROUNDS.map((preset, index) => {
          const active = selected === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              className="animated-background-option"
              style={{ backgroundImage: previewBackground(preset) }}
              data-style={preset.style}
              data-testid={`animated-background-option-${index + 1}`}
              aria-label={`Choisir ${preset.label}`}
              aria-pressed={active}
              title={preset.label}
              onClick={() => choose(preset.id)}
            >
              <span className="animated-background-option-label">
                {preset.label}
                {active && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              </span>
            </button>
          );
        })}
      </div>
      {notice && <p className="mt-2 text-xs" role="status">{notice}</p>}
    </section>
  );
}
