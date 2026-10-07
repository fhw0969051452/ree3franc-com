// Visibilité des deux plans de défilement : images du centre (PremiumBorders)
// et ruban du fond (BorderBackground). Préférences locales au navigateur,
// indépendantes l'une de l'autre et du mode du ruban.
export const SLIDESHOW_VISIBILITY_EVENT = "central:slideshow-visibility";

const CENTER_KEY = "central:hide-center-slideshow";
const BORDER_KEY = "central:hide-border-slideshow";

const read = (key: string): boolean => {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
};

const write = (key: string, hidden: boolean) => {
  try {
    localStorage.setItem(key, hidden ? "1" : "0");
  } catch {
    /* stockage optionnel */
  }
  window.dispatchEvent(new Event(SLIDESHOW_VISIBILITY_EVENT));
};

export const isCenterSlideshowHidden = (): boolean => read(CENTER_KEY);
export const setCenterSlideshowHidden = (hidden: boolean) => write(CENTER_KEY, hidden);

export const isBorderSlideshowHidden = (): boolean => read(BORDER_KEY);
export const setBorderSlideshowHidden = (hidden: boolean) => write(BORDER_KEY, hidden);
