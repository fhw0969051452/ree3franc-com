export const MENU_BAR_POSTERS_KEY = "central20158.menu-bar-posters.v1";
export const MENU_BAR_POSTERS_EVENT = "site-menu-bar-posters-change";
export type MenuBarPosters = "off" | "on";

export function readMenuBarPosters(): MenuBarPosters {
  try { return localStorage.getItem(MENU_BAR_POSTERS_KEY) === "on" ? "on" : "off"; }
  catch { return "off"; }
}

export function applyMenuBarPosters(value = readMenuBarPosters()) {
  document.documentElement.dataset.menuBarPosters = value;
}

export function saveMenuBarPosters(value: MenuBarPosters) {
  try { localStorage.setItem(MENU_BAR_POSTERS_KEY, value); } catch { /* Session-only when storage is unavailable. */ }
  applyMenuBarPosters(value);
  window.dispatchEvent(new Event(MENU_BAR_POSTERS_EVENT));
}
