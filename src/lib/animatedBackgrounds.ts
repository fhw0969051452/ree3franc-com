import { THEME_CATALOG } from "@/lib/legacyThemeCatalog";
import { selectDistinctAmbiences } from "@/lib/siteAmbiences";

export const ANIMATED_BACKGROUND_STORAGE_KEY = "central20158.animated-background.v1";
export const ANIMATED_BACKGROUND_EVENT = "central20158:animated-background";

export const ANIMATED_BACKGROUND_STYLES = ["aurora", "liquid", "prism", "halo", "silk"] as const;
export type AnimatedBackgroundStyle = (typeof ANIMATED_BACKGROUND_STYLES)[number];

const styleLabels: Record<AnimatedBackgroundStyle, string> = {
  aurora: "Aurore",
  liquid: "Liquide",
  prism: "Prisme",
  halo: "Halo",
  silk: "Soie",
};

const styles = selectDistinctAmbiences(THEME_CATALOG, 50);

export const ANIMATED_BACKGROUNDS = styles.map((theme, index) => {
  const style = ANIMATED_BACKGROUND_STYLES[index % ANIMATED_BACKGROUND_STYLES.length];
  return {
    id: `${theme.id}-${style}`,
    label: `${theme.label} · ${styleLabels[style]}`,
    style,
    theme,
  };
});

const tokenNames = [
  "--animated-backdrop-base",
  "--animated-backdrop-primary",
  "--animated-backdrop-accent",
  "--animated-backdrop-tertiary",
] as const;

const applyPreset = (id: string | null) => {
  const root = document.documentElement;
  if (id === null) {
    root.removeAttribute("data-animated-background");
    root.removeAttribute("data-animated-background-style");
    tokenNames.forEach((name) => root.style.removeProperty(name));
    return true;
  }

  const preset = ANIMATED_BACKGROUNDS.find((item) => item.id === id);
  if (!preset) return false;

  root.dataset.animatedBackground = preset.id;
  root.dataset.animatedBackgroundStyle = preset.style;
  root.style.setProperty("--animated-backdrop-base", preset.theme.backgroundHex);
  root.style.setProperty("--animated-backdrop-primary", preset.theme.primaryHex);
  root.style.setProperty("--animated-backdrop-accent", preset.theme.accentHex);
  root.style.setProperty("--animated-backdrop-tertiary", preset.theme.tertiaryHex);
  return true;
};

export function getAnimatedBackgroundId(): string | null {
  try {
    const id = window.localStorage.getItem(ANIMATED_BACKGROUND_STORAGE_KEY);
    return ANIMATED_BACKGROUNDS.some((item) => item.id === id) ? id : null;
  } catch {
    return null;
  }
}

export function setAnimatedBackground(id: string | null): boolean {
  if (!applyPreset(id)) return false;
  try {
    if (id === null) window.localStorage.removeItem(ANIMATED_BACKGROUND_STORAGE_KEY);
    else window.localStorage.setItem(ANIMATED_BACKGROUND_STORAGE_KEY, id);
  } catch {
    window.dispatchEvent(new Event(ANIMATED_BACKGROUND_EVENT));
    return false;
  }
  window.dispatchEvent(new Event(ANIMATED_BACKGROUND_EVENT));
  return true;
}

export function restoreAnimatedBackground() {
  applyPreset(getAnimatedBackgroundId());
}
