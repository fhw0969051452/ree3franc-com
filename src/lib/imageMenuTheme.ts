// Image menu themes: one picture painted once on menu bar, rubric buttons and panels. Device-local, no services.
import street from "@/assets/menu-themes/theme-street_tunning_1.webp.asset.json";
import tokyo from "@/assets/menu-themes/theme-yinwinwloTOKYOSQ_6.webp.asset.json";
import autre from "@/assets/menu-themes/theme-autre_version_1.webp.asset.json";
import plus from "@/assets/menu-themes/theme-plus.webp.asset.json";
import nacre from "@/assets/menu-themes/theme-blanc_nacrer.webp.asset.json";

export type ImageTheme = { code: string; url: string };
export const IMAGE_THEMES: ImageTheme[] = [
  { code: "IMG-01", url: street.url }, { code: "IMG-02", url: tokyo.url }, { code: "IMG-03", url: autre.url },
  { code: "IMG-04", url: plus.url }, { code: "IMG-05", url: nacre.url },
];
const ACTIVE_KEY = "image-menu-theme";
const CUSTOM_KEY = "image-menu-theme-custom";
/** Owner-chosen site default (pearl white glass) until a visitor picks another. */
export const DEFAULT_IMAGE_THEME = "IMG-05";
export const IMAGE_THEME_EVENT = "image-menu-theme-change";

export function readCustomThemes(): ImageTheme[] {
  try { const v = JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}
export const allImageThemes = () => [...readCustomThemes(), ...IMAGE_THEMES];
export const readImageThemeCode = () => { try { return const v = localStorage.getItem(ACTIVE_KEY); return v === null ? DEFAULT_IMAGE_THEME : v === "none" ? "" : v; } catch { return DEFAULT_IMAGE_THEME; } };

export function applyImageTheme(code = readImageThemeCode()) {
  const root = document.documentElement;
  const theme = allImageThemes().find((t) => t.code.toUpperCase() === code.toUpperCase());
  if (!theme) { delete root.dataset.imageTheme; root.style.removeProperty("--rubric-polished-media"); root.style.removeProperty("--image-theme-url"); return; }
  root.dataset.imageTheme = theme.code;
  const u = `url("${theme.url}")`;
  root.style.setProperty("--image-theme-url", u);
  root.style.setProperty("--rubric-polished-media", u, "important");
}
export function saveImageTheme(code: string) {
  try { localStorage.setItem(ACTIVE_KEY, code || "none"); } catch { /* session only */ }
  applyImageTheme(code);
  window.dispatchEvent(new Event(IMAGE_THEME_EVENT));
}

/** Downscale a visitor's picture in the browser and keep it on this device under a new code. */
export async function importImageTheme(file: File): Promise<ImageTheme> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 720 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const url = c.toDataURL("image/webp", 0.8);
  const list = readCustomThemes();
  const next = list.reduce((n, t) => Math.max(n, Number(t.code.replace(/\D/g, "")) || 0), 0) + 1;
  const theme = { code: `LIBRE-${String(next).padStart(2, "0")}`, url };
  const updated = [theme, ...list].slice(0, 6);
  try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(updated)); } catch { updated.splice(1); localStorage.setItem(CUSTOM_KEY, JSON.stringify(updated)); }
  saveImageTheme(theme.code);
  return theme;
}
export function removeCustomTheme(code: string) {
  try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(readCustomThemes().filter((t) => t.code !== code))); } catch { /* ignore */ }
  if (readImageThemeCode() === code) saveImageTheme(""); else window.dispatchEvent(new Event(IMAGE_THEME_EVENT));
}
