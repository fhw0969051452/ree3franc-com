export const GLASS_FINISH_KEY = "central20158.glass-finish.v1";
export const GLASS_FINISH_EVENT = "site-glass-finish-change";
export type GlassFinish = "legacy" | "glossy";
export const POLISHED_MENU_CODE = "#8C9298";

export function readGlassFinish(): GlassFinish {
  try { return localStorage.getItem(GLASS_FINISH_KEY) === "legacy" ? "legacy" : "glossy"; }
  catch { return "glossy"; }
}

export function applyGlassFinish(finish = readGlassFinish()) {
  document.documentElement.dataset.glassFinish = finish;
}

export function saveGlassFinish(finish: GlassFinish) {
  try { localStorage.setItem(GLASS_FINISH_KEY, finish); } catch { /* Session-only when storage is unavailable. */ }
  applyGlassFinish(finish);
  window.dispatchEvent(new Event(GLASS_FINISH_EVENT));
}
export const BUTTON_GLASS_KEY = "central20158.button-glass.v1";
export type ButtonGlass = "colored" | "bulb";

export function readButtonGlass(): ButtonGlass {
  try { return localStorage.getItem(BUTTON_GLASS_KEY) === "bulb" ? "bulb" : "colored"; }
  catch { return "colored"; }
}

export function applyButtonGlass(look = readButtonGlass()) {
  document.documentElement.dataset.buttonGlass = look;
}

export function saveButtonGlass(look: ButtonGlass) {
  try { localStorage.setItem(BUTTON_GLASS_KEY, look); } catch { /* Session-only when storage is unavailable. */ }
  applyButtonGlass(look);
  window.dispatchEvent(new Event(GLASS_FINISH_EVENT));
}

/** Restore the default polished plate without changing palette or media. */
export function savePolishedMenu() {
  saveGlassFinish("glossy");
  saveButtonGlass("colored");
}

/** Appearance catalogues are append-only: display the newest additions first. */
export function newestAppearanceFirst<T>(appearances: readonly T[]): T[] {
  return [...appearances].reverse();
}
