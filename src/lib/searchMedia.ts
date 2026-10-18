import searchImage from "@/assets/search/central-search-default.png.asset.json";

export const DEFAULT_SEARCH_IMAGE = `https://ree-3.com${searchImage.url}`;
export const SEARCH_IMAGE_WIDTH = 1792;
export const SEARCH_IMAGE_HEIGHT = 768;

/** Keep title-specific trailer imagery authoritative; use the site image only as fallback. */
export function trailerSearchImage(image?: string | null) {
  return image?.trim() || DEFAULT_SEARCH_IMAGE;
}