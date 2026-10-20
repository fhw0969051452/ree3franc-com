// Canonical list of every public name, domain and spelling variant the site
// must be findable under. Used by index.html keywords, LocalizedHead JSON-LD
// alternateName and the static catalogue generator — keep all three in sync
// by importing from here (scripts import the same array).
export const SITE_ALIASES = [
  "Central 20158",
  "Central20158",
  "Centralc20158",
  "ree",
  "ree 3",
  "ree3",
  "ree-3",
  "ree-3.com",
  "ree3.com",
  "ree3franc",
  "ree3franc.com",
  "ree3 franc",
  "ree3 franc.com",
  "Lovanet",
  "lovanet.fr",
  "animeofficiel.com",
  "animeofficiel",
  "anime officiel",
  "anime-officiel",
] as const;

export const SITE_ALIAS_KEYWORDS = SITE_ALIASES.join(", ");
