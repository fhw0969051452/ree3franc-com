/** Barre de menu libre : position et largeur choisies par le visiteur, comme la bannière vidéo flottante. */
export type NavFloat = { x: number; y: number; width: number; height?: number };
const KEY = "ree3franc.nav-float.v1";
export const NAV_FLOAT_EVENT = "central20158:nav-float";
export const NAV_FLOAT_MIN_WIDTH = 320;
export const NAV_FLOAT_DEFAULT_HEIGHT = 102;
export type NavResizeEdge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

export const clampNavFloat = (f: NavFloat, height = 64): NavFloat => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.round(Math.min(Math.max(vw < 768 ? 240 : NAV_FLOAT_MIN_WIDTH, f.width), vw - 8));
  const fittedHeight = Math.round(Math.min(Math.max(vw < 768 ? 64 : 88, f.height ?? height), Math.min(240, vh - 8)));
  return {
    width,
    ...(f.height !== undefined ? { height: fittedHeight } : {}),
    x: Math.round(Math.min(Math.max(4, f.x), Math.max(4, vw - width - 4))),
    y: Math.round(Math.min(Math.max(4, f.y), Math.max(4, vh - fittedHeight - 4))),
  };
};

export const resizeNavFloat = (start: NavFloat, edge: NavResizeEdge, dx: number, dy: number): NavFloat => {
  const height = start.height ?? NAV_FLOAT_DEFAULT_HEIGHT;
  const next = clampNavFloat({ ...start,
    width: start.width + (edge.includes("e") ? dx : edge.includes("w") ? -dx : 0),
    height: height + (edge.includes("s") ? dy : edge.includes("n") ? -dy : 0),
  });
  return clampNavFloat({ ...next,
    x: start.x + (edge.includes("w") ? start.width - next.width : 0),
    y: start.y + (edge.includes("n") ? height - (next.height ?? height) : 0),
  });
};

export const loadNavFloat = (): NavFloat | null => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (v && [v.x, v.y, v.width].every((n: unknown) => typeof n === "number" && Number.isFinite(n)) && (v.height === undefined || (typeof v.height === "number" && Number.isFinite(v.height)))) return clampNavFloat(v as NavFloat);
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
