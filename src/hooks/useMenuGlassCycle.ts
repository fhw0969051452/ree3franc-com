import { useEffect, type RefObject } from "react";
import { SITE_AMBIENCES } from "@/lib/siteAmbiences";

/** Animate only the optical rail; labels and the selected site theme stay fixed. */
export function useMenuGlassCycle(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const rail = ref.current;
    if (!rail) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animation: Animation | undefined;
    const start = () => {
      animation?.cancel();
      if (reduced.matches) return;
      const palettes = [...SITE_AMBIENCES, SITE_AMBIENCES[0]].filter(Boolean);
      animation = rail.animate(palettes.map((palette) => ({
        "--menu-cycle-a": `hsl(${palette.primaryHsl})`,
        "--menu-cycle-b": `hsl(${palette.accentHsl})`,
        "--menu-cycle-c": `hsl(${palette.tertiaryHsl})`,
      })), { duration: 160000, iterations: Infinity, easing: "linear" });
      if (document.hidden) animation.pause();
    };
    const visibility = () => document.hidden ? animation?.pause() : animation?.play();
    start();
    reduced.addEventListener("change", start);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      animation?.cancel();
      reduced.removeEventListener("change", start);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [ref]);
}