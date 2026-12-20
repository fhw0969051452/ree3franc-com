import { THEME_CATALOG, type ThemeOption } from "@/lib/legacyThemeCatalog";

// Farthest-point sampling of the recovered catalogue compares all three colours
// and the background, not just slightly different primary hex codes.
const rgb = (hex: string) => [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
const vector = (theme: ThemeOption) => [theme.primaryHex, theme.accentHex, theme.tertiaryHex, theme.backgroundHex].flatMap(rgb);
const distance = (first: number[], second: number[]) => {
  let total = 0;
  for (let index = 0; index < first.length; index += 1) {
    total += (first[index] - second[index]) ** 2;
  }
  return total;
};
export function selectDistinctAmbiences(catalog: ThemeOption[], count: number): ThemeOption[] {
  const pool = catalog.filter((theme) => theme.variant === "Vibrant" || theme.variant === "Doux");
  const first = pool.find((theme) => theme.id === "glacier-vibrant-glasswave") ?? pool[0];
  if (!first) return [];
  const vectors = new Map(pool.map((theme) => [theme, vector(theme)]));
  const selected = [first];
  const selectedSet = new Set(selected);
  const nearestDistance = new Map(pool.map((theme) => [
    theme,
    distance(vectors.get(theme)!, vectors.get(first)!),
  ]));
  while (selected.length < count && selected.length < pool.length) {
    let next: ThemeOption | undefined;
    let farthestDistance = -Infinity;
    for (const candidate of pool) {
      if (selectedSet.has(candidate)) continue;
      const currentDistance = nearestDistance.get(candidate) ?? Infinity;
      if (currentDistance > farthestDistance) {
        next = candidate;
        farthestDistance = currentDistance;
      }
    }
    if (!next) break;
    selected.push(next);
    selectedSet.add(next);
    const nextVector = vectors.get(next)!;
    for (const candidate of pool) {
      if (selectedSet.has(candidate)) continue;
      const candidateVector = vectors.get(candidate)!;
      const currentDistance = nearestDistance.get(candidate) ?? Infinity;
      nearestDistance.set(candidate, Math.min(currentDistance, distance(candidateVector, nextVector)));
    }
  }
  return selected;
}
export const SITE_AMBIENCES = selectDistinctAmbiences(THEME_CATALOG, 40);
export const SITE_AMBIENCE_EVENT = "central20158:site-ambience";
const pairs = (t: ThemeOption): Record<string, string> => ({
  "--background": t.backgroundHsl, "--foreground": t.foregroundHsl,
  "--card": t.cardHsl, "--card-foreground": t.cardForegroundHsl,
  "--popover": t.card2Hsl, "--popover-foreground": t.overlayForegroundHsl,
  "--secondary": t.card2Hsl, "--secondary-foreground": t.cardForegroundHsl,
  "--muted": t.card2Hsl, "--muted-foreground": t.mutedHsl,
  "--border": t.borderHsl, "--input": t.borderHsl,
  "--primary": t.primaryHsl, "--primary-foreground": t.primaryForegroundHsl,
  "--accent": t.accentHsl, "--accent-foreground": t.primaryForegroundHsl,
  "--ring": t.ringHsl, "--surface": t.cardHsl, "--surface-elevated": t.card2Hsl,
  "--neon-cyan": t.primaryHsl, "--neon-magenta": t.accentHsl, "--neon-purple": t.tertiaryHsl,
  "--theme-bg": t.backgroundHex, "--theme-card": t.cardHex, "--theme-card-2": t.card2Hex,
  "--theme-border": t.borderHex, "--theme-border-soft": t.borderSoft, "--theme-border-strong": t.borderStrong,
  "--theme-overlay": t.overlay, "--theme-overlay-strong": t.overlayStrong,
  "--theme-fg-on-bg": t.foregroundHex, "--theme-fg-on-card": t.cardForegroundHex,
  "--theme-fg-on-overlay": t.overlayForegroundHex, "--theme-muted": t.mutedHex,
  "--theme-link": t.primaryHex, "--theme-link-hover": t.accentHex,
  "--theme-neon-a": t.primaryHex, "--theme-neon-b": t.accentHex, "--theme-neon-c": t.tertiaryHex,
  "--theme-glow": t.glow, "--theme-glow-2": t.glowSoft, "--theme-ring": t.ringHex,
  "--site-tint": t.pageTint, "--gradient-hero": t.heroGradient,
  "--gradient-neon": `linear-gradient(135deg, ${t.primaryHex}, ${t.accentHex} 52%, ${t.tertiaryHex})`,
  "--nav-theme-bg": t.overlay, "--nav-theme-surface": t.overlayStrong,
  "--nav-theme-accent": t.primaryHex, "--nav-theme-accent-2": t.accentHex, "--nav-theme-accent-3": t.tertiaryHex,
  "--bubble-a": t.primaryHex, "--bubble-b": t.accentHex, "--bubble-c": t.tertiaryHex,
  "--nav-theme-text": t.overlayForegroundHex,
});
export function clearAmbienceTokens() {
  const sample = THEME_CATALOG[0];
  if (!sample) return;
  Object.keys(pairs(sample)).forEach((key) => document.documentElement.style.removeProperty(key));
  delete document.documentElement.dataset.colourAmbience;
}
export function applyLegacyAmbience(theme: ThemeOption) {
  const root = document.documentElement;
  Object.entries(pairs(theme)).forEach(([key, value]) => root.style.setProperty(key, value));
  root.dataset.colourAmbience = theme.id;
  root.dataset.menuTheme = theme.id;
  root.style.setProperty("--menu-theme-background", theme.backgroundHex);
  root.style.setProperty("--menu-theme-accent", theme.primaryHex);
  root.style.setProperty("--menu-theme-accent-2", theme.accentHex);
  root.style.setProperty("--menu-theme-accent-3", theme.tertiaryHex);
  root.style.setProperty("--menu-theme-ink", theme.overlayForegroundHex);
  localStorage.setItem("lovanet.theme", theme.id);
  window.dispatchEvent(new Event(SITE_AMBIENCE_EVENT));
}
