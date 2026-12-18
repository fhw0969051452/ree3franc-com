/**
 * Préférences partagées de la bannière flottante du pied de page.
 * Le pied de page lit et ajuste ces valeurs, le panneau « Fonds et défilement » les modifie.
 */
const SIZE_KEY = "ree3franc.footer-video.size.v1";
const DRAG_DISMISS_KEY = "ree3franc.footer-video.drag-dismiss.v1";
const BOX_KEY = "ree3franc.footer-video.box.v1";

export const FOOTER_BANNER_SIZE_KEY = SIZE_KEY;
export const FOOTER_BANNER_BOX_KEY = BOX_KEY;
export const FOOTER_BANNER_EVENT = "central20158:footer-banner";

export type FooterBannerSize = "compact" | "normal";
export type FooterBannerBox = { width: number; height: number };

export const FOOTER_BANNER_MIN_WIDTH = 280;
export const FOOTER_BANNER_MAX_WIDTH = 1400;
const PRESET_WIDTH: Record<FooterBannerSize, number> = { compact: 420, normal: 640 };

// Format portrait par défaut (hauteur = 1,4 × largeur, limitée à l'écran) ; la vidéo remplit le cadre.
const PORTRAIT_RATIO = 1.4;

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Stockage indisponible : la préférence reste valable pour l'affichage en cours.
  }
  window.dispatchEvent(new Event(FOOTER_BANNER_EVENT));
};

/** Hauteur minimale d'une largeur donnée : le format vidéo 16/9, jamais moins. */
export const bannerRatioHeight = (width: number) => Math.round((width * 9) / 16);

/** Ajuste une taille pour qu'elle tienne dans l'écran et ne déforme jamais la vidéo. */
export const clampFooterBannerBox = (box: FooterBannerBox): FooterBannerBox => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(Math.max(FOOTER_BANNER_MIN_WIDTH, box.width), Math.min(vw - 16, FOOTER_BANNER_MAX_WIDTH));
  const height = Math.min(Math.max(bannerRatioHeight(width), box.height), vh - 16);
  return { width: Math.round(width), height: Math.round(height) };
};

export const footerBannerPreset = (size: FooterBannerSize): FooterBannerBox => {
  const ratio = window.innerWidth < 768 ? (size === "compact" ? 0.7 : 0.82) : (size === "compact" ? 0.86 : 0.94);
  const width = Math.min(window.innerWidth * ratio, PRESET_WIDTH[size]);
  return clampFooterBannerBox({ width, height: Math.round(width * PORTRAIT_RATIO) });
};

export const getFooterBannerSize = (): FooterBannerSize => {
  const saved = read(SIZE_KEY);
  if (saved === "compact") return "compact";
  return read(BOX_KEY) ? "normal" : "compact";
};

export const getFooterBannerBox = (): FooterBannerBox => {
  const raw = read(BOX_KEY);
  if (raw) {
    try {
      return clampFooterBannerBox(JSON.parse(raw) as FooterBannerBox);
    } catch {
      // Taille illisible : on revient au préréglage.
    }
  }
  return footerBannerPreset(getFooterBannerSize());
};

export const setFooterBannerBox = (box: FooterBannerBox) => write(BOX_KEY, JSON.stringify(clampFooterBannerBox(box)));

export const setFooterBannerSize = (size: FooterBannerSize) => {
  try {
    localStorage.setItem(SIZE_KEY, size);
  } catch {
    // Stockage indisponible : la taille est malgré tout appliquée à l'écran.
  }
  setFooterBannerBox(footerBannerPreset(size));
};

/** Retirer la bannière en la tirant vers le bas : activé par défaut. */
export const isDragDismissEnabled = () => read(DRAG_DISMISS_KEY) !== "0";

export const setDragDismissEnabled = (enabled: boolean) => write(DRAG_DISMISS_KEY, enabled ? "1" : "0");
