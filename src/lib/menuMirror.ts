export const MENU_MIRROR_KEY = "central20158.menu-mirror.v1";
export const MENU_MIRROR_EVENT = "site-menu-mirror-change";
export type MenuMirror = "off" | "on";

/** Consume fast pairs rather than treating every tap in a triple as a new pair. */
export function advanceMirrorTap(previous: number | null, now: number) {
  const double = previous !== null && now >= previous && now - previous <= 600;
  return { double, lastTap: double ? null : now };
}

/** The bar keeps its normal direction unless the visitor flipped it on this device. */
export function readMenuMirror(): MenuMirror {
  try { return localStorage.getItem(MENU_MIRROR_KEY) === "on" ? "on" : "off"; }
  catch { return "off"; }
}

export function applyMenuMirror(mode = readMenuMirror()) {
  document.documentElement.dataset.menuMirror = mode;
}

export function saveMenuMirror(mode: MenuMirror) {
  try { localStorage.setItem(MENU_MIRROR_KEY, mode); } catch { /* Session-only when storage is unavailable. */ }
  applyMenuMirror(mode);
  window.dispatchEvent(new Event(MENU_MIRROR_EVENT));
}

export function toggleMenuMirror(): MenuMirror {
  const next: MenuMirror = readMenuMirror() === "on" ? "off" : "on";
  saveMenuMirror(next);
  return next;
}
