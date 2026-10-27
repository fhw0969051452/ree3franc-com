import searchImage from "@/assets/search/central-search-default.png.asset.json";

export const DEFAULT_SEARCH_IMAGE = `https://animeofficiel.com${searchImage.url}`;
export const SEARCH_IMAGE_WIDTH = 1792;
export const SEARCH_IMAGE_HEIGHT = 768;

/** Visuel du logo du menu : carte de bande-annonce affichée dans les résultats des moteurs. */
export const TRAILER_CARD_IMAGE = "https://animeofficiel.com/trailer-card-logo.jpg";

/** Search engines always get the menu-logo card for trailers, whatever the title's own poster. */
export function trailerSearchImage(_image?: string | null) {
  return TRAILER_CARD_IMAGE;
}