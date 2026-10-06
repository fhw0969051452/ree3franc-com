// Single source of truth for the locale list and Locale type.
// Kept free of heavy imports so pageCopy.ts and seoI18n.ts can share it without cycles.
import { EXTRA_LOCALES, type ExtraLocale } from "./seoI18nExtra";

export const BASE_LOCALES = ["fr", "en", "es", "de", "it", "pt", "ja", "zh"] as const;
export type BaseLocale = (typeof BASE_LOCALES)[number];

export type Locale = BaseLocale | ExtraLocale;
export const DEFAULT_LOCALE: Locale = "fr";
