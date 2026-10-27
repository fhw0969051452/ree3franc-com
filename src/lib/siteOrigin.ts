const FALLBACK_SITE_ORIGIN = "https://animeofficiel.com";

export function getSiteOrigin() {
  // Consolidate all legacy domains and previews under the public primary.
  return FALLBACK_SITE_ORIGIN;
}
