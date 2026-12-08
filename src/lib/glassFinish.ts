export const GLASS_FINISH_KEY = "central20158.glass-finish.v1";
export const GLASS_FINISH_EVENT = "site-glass-finish-change";
export type GlassFinish = "legacy" | "glossy";
export const POLISHED_MENU_CODE = "#8C9298";
export const SILVER_MENU_CODE = "#C4C9CC";
export const SAVED_SITE_STYLE_CODE = "#D8E1E8";
export const SAVED_SITE_STYLE_KEY = "central20158.saved-site-style.v1";
export type SavedSiteStyle = { theme: string; finish: GlassFinish; glass: ButtonGlass; plate: MenuPlate };

export function captureSiteStyle(): SavedSiteStyle {
  return { theme: localStorage.getItem("lovanet.theme") || "aurora", finish: readGlassFinish(), glass: readButtonGlass(), plate: readMenuPlate() };
}

export function readSavedSiteStyle(): SavedSiteStyle | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(SAVED_SITE_STYLE_KEY) || "null");
    if (value && typeof value.theme === "string" && ["legacy", "glossy"].includes(value.finish) && ["colored", "bulb"].includes(value.glass) && ["original", "silver"].includes(value.plate)) return value;
  } catch { /* No saved style on this device. */ }
}

export function saveCurrentSiteStyle(): SavedSiteStyle {
  const style = captureSiteStyle();
  try { localStorage.setItem(SAVED_SITE_STYLE_KEY, JSON.stringify(style)); } catch { /* Session-only. */ }
  return style;
}

export function restoreSiteStyle(style: SavedSiteStyle) {
  try { localStorage.setItem(MENU_PLATE_KEY, style.plate); } catch { /* Session-only. */ }
  saveGlassFinish(style.finish);
  saveButtonGlass(style.glass);
}
export const MENU_PLATE_KEY = "central20158.menu-plate.v1";
export type MenuPlate = "original" | "silver";

export function readMenuPlate(): MenuPlate {
  try { return localStorage.getItem(MENU_PLATE_KEY) === "original" ? "original" : "silver"; }
  catch { return "silver"; }
}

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
  document.documentElement.dataset.menuPlate = readMenuPlate();
}

export function saveButtonGlass(look: ButtonGlass) {
  try { localStorage.setItem(BUTTON_GLASS_KEY, look); } catch { /* Session-only when storage is unavailable. */ }
  applyButtonGlass(look);
  window.dispatchEvent(new Event(GLASS_FINISH_EVENT));
}

/** Restore the default polished plate without changing palette or media. */
export function savePolishedMenu(plate: MenuPlate = "original") {
  try { localStorage.setItem(MENU_PLATE_KEY, plate); } catch { /* Session-only when storage is unavailable. */ }
  saveGlassFinish("glossy");
  saveButtonGlass("colored");
  document.documentElement.dataset.menuPlate = plate;
}

/** Appearance catalogues are append-only: display the newest additions first. */
export function newestAppearanceFirst<T>(appearances: readonly T[]): T[] {
  return [...appearances].reverse();
}

/** Warm wavy-glass skin taken from the launch screen; device-local, on by default. */
export const PRISM_SKIN_KEY = "central20158.prism-skin.v1";
export const PRISM_SKIN_CODE = "#FF7A9C";
export function readPrismSkin(): boolean {
  try { return localStorage.getItem(PRISM_SKIN_KEY) !== "off"; } catch { return true; }
}
export function applyPrismSkin(on = readPrismSkin()) {
  document.documentElement.dataset.prismSkin = on ? "on" : "off";
}
export function savePrismSkin(on: boolean) {
  try { localStorage.setItem(PRISM_SKIN_KEY, on ? "on" : "off"); } catch { /* Session-only. */ }
  applyPrismSkin(on);
  window.dispatchEvent(new Event(GLASS_FINISH_EVENT));
}
