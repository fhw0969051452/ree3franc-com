// Image menu themes: one picture painted once on menu bar, rubric buttons and panels. Device-local, no services.
import street from "@/assets/menu-themes/theme-street_tunning_1.webp.asset.json";
import tokyo from "@/assets/menu-themes/theme-yinwinwloTOKYOSQ_6.webp.asset.json";
import autre from "@/assets/menu-themes/theme-autre_version_1.webp.asset.json";
import plus from "@/assets/menu-themes/theme-plus.webp.asset.json";
import nacre from "@/assets/menu-themes/theme-blanc_nacrer.webp.asset.json";
import { GTGWHTE_IMAGES } from "@/lib/gtgwhteBackgrounds";
import { isBackgroundMediaDeleted } from "@/lib/backgroundSlideshowConfig";
import { readRotationDuration, saveRotationDuration } from "@/lib/rotationDuration";

export type ImageTheme = { code: string; url: string };
export const IMAGE_THEMES: ImageTheme[] = [
  { code: "IMG-01", url: street.url }, { code: "IMG-02", url: tokyo.url }, { code: "IMG-03", url: autre.url },
  { code: "IMG-04", url: plus.url }, { code: "IMG-05", url: nacre.url },
];
const ACTIVE_KEY = "image-menu-theme";
const CUSTOM_KEY = "image-menu-theme-custom";
const ROTATION_KEY = "gtgwhte.menu-image-rotation";
const DURATION_KEY = "gtgwhte.menu-image-rotation-seconds";
export const MENU_IMAGE_ROTATION_INTERVAL = 77_000;
export const PROVIDED_IMAGE_THEMES: ImageTheme[] = GTGWHTE_IMAGES.map((image, index) => ({
  code: `GTG-${String(index + 1).padStart(2, "0")}`, url: image.url,
}));
export const DEFAULT_IMAGE_THEME = PROVIDED_IMAGE_THEMES[0].code;
export const IMAGE_THEME_EVENT = "image-menu-theme-change";

export function readCustomThemes(): ImageTheme[] {
  try { const v = JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}
export const providedImageThemes = () => PROVIDED_IMAGE_THEMES.filter((theme) => !isBackgroundMediaDeleted(theme.url));
export const allImageThemes = () => [...providedImageThemes(), ...readCustomThemes(), ...IMAGE_THEMES];
export const readImageThemeCode = () => { try { const v = localStorage.getItem(ACTIVE_KEY); return v === null ? providedImageThemes()[0]?.code ?? "" : v === "none" ? "" : v; } catch { return DEFAULT_IMAGE_THEME; } };
export const readMenuImageDuration = () => readRotationDuration(DURATION_KEY, MENU_IMAGE_ROTATION_INTERVAL);
export const saveMenuImageDuration = (seconds: number) => saveRotationDuration(DURATION_KEY, seconds, IMAGE_THEME_EVENT);

export function readMenuImageRotation(): boolean {
  try {
    const saved = localStorage.getItem(ROTATION_KEY);
    return saved === null ? localStorage.getItem(ACTIVE_KEY) === null : saved === "1";
  } catch { return true; }
}

function setActiveTheme(code: string) {
  localStorage.setItem(ACTIVE_KEY, code || "none");
  applyImageTheme(code);
  window.dispatchEvent(new Event(IMAGE_THEME_EVENT));
}

export function saveMenuImageRotation(enabled: boolean) {
  localStorage.setItem(ROTATION_KEY, enabled ? "1" : "0");
  const provided = providedImageThemes();
  const current = readImageThemeCode();
  if (enabled && !provided.some((theme) => theme.code === current)) setActiveTheme(provided[0]?.code ?? "");
  else window.dispatchEvent(new Event(IMAGE_THEME_EVENT));
}

export function rotateMenuImage() {
  const provided = providedImageThemes();
  if (!provided.length) { applyImageTheme(""); return; }
  const index = provided.findIndex((theme) => theme.code === readImageThemeCode());
  try {
    localStorage.setItem(ROTATION_KEY, "1");
    setActiveTheme(provided[(index + 1) % provided.length].code);
  } catch (error) {
    console.error("Impossible de faire défiler les images du menu.", error);
  }
}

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
  localStorage.setItem(ROTATION_KEY, "0");
  setActiveTheme(code);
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
