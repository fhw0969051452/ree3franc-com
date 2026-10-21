/** Barre de menu libre : position et largeur choisies par le visiteur, comme la bannière vidéo flottante. */
export type NavFloat = { x: number; y: number; width: number };
const KEY = "ree3franc.nav-float.v1";
export const NAV_FLOAT_EVENT = "central20158:nav-float";
export const NAV_FLOAT_MIN_WIDTH = 320;

export const clampNavFloat = (f: NavFloat, height = 64): NavFloat => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.round(Math.min(Math.max(NAV_FLOAT_MIN_WIDTH, f.width), vw - 8));
  return {
    width,
    x: Math.round(Math.min(Math.max(4, f.x), Math.max(4, vw - width - 4))),
    y: Math.round(Math.min(Math.max(4, f.y), Math.max(4, vh - height - 4))),
  };
};

export const loadNavFloat = (): NavFloat | null => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (v && [v.x, v.y, v.width].every((n: unknown) => typeof n === "number" && Number.isFinite(n))) return v as NavFloat;
  } catch { /* stockage indisponible */ }
  return null;
};

export const saveNavFloat = (value: NavFloat | null) => {
  try {
    if (value) localStorage.setItem(KEY, JSON.stringify(value));
    else localStorage.removeItem(KEY);
  } catch { /* stockage indisponible */ }
  window.dispatchEvent(new Event(NAV_FLOAT_EVENT));
};
