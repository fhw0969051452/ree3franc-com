import { Eye, EyeOff } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { menuText } from "@/lib/menuI18n";
import { setBorderSlideshowHidden, setCenterSlideshowHidden, useSlideshowVisibility } from "@/lib/slideshowVisibility";

/** Deux interrupteurs verre translucide, texte blanc fort, style du panneau carrousel. */
export function SlideshowVisibilityToggles() {
  const { locale } = useLocale();
  const { center, border } = useSlideshowVisibility();
  const rows = [
    { id: "center", label: menuText(locale, "centerImages"), hidden: center, set: setCenterSlideshowHidden },
    { id: "border", label: menuText(locale, "borderSlideshow"), hidden: border, set: setBorderSlideshowHidden },
  ];
  return (
    <div className="mb-4 grid gap-2 sm:grid-cols-2" data-testid="slideshow-visibility-toggles">
      {rows.map(row => {
        const Icon = row.hidden ? EyeOff : Eye;
        const action = menuText(locale, row.hidden ? "showSlideshow" : "hideSlideshow");
        return (
          <button
            key={row.id}
            type="button"
            data-testid={`toggle-${row.id}-slideshow`}
            aria-pressed={row.hidden}
            onClick={() => row.set(!row.hidden)}
            className="slideshow-glass-toggle flex min-h-12 items-center gap-3 rounded-2xl px-4 py-2 text-left"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-foreground/30 bg-foreground/10">
              <Icon className="h-4 w-4" />
            </span>
            <span className="flex flex-col">
              <span className="text-[0.7rem] font-bold uppercase tracking-[0.14em]">{row.label}</span>
              <span className="text-[0.65rem] opacity-80">{action}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
