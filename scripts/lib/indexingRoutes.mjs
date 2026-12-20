import { readdirSync } from "node:fs";

export const SITE = "https://gtgwhte.com";

const BASE_PATHS = [
  "/",
  "/moments",
  "/cinema",
  "/prochainement",
  "/selection",
  "/studio-ia",
  "/monde",
  "/actus",
  "/magasin",
  "/partenaires",
  "/connexion",
  "/thematiques",
  "/nous-ecrire",
  "/a-propos.html",
  "/podium",
];

export const LOCALES = ["en", "es", "de", "it", "pt", "ja", "zh", "ko", "ar", "hi", "ru", "tr", "nl", "pl", "id", "vi", "th"];
const REPERTOIRE = readdirSync("public").filter((file) => /^repertoire.*\.html$/.test(file)).map((file) => `/${file}`);

export const KEY_PATHS = [
  ...BASE_PATHS,
  ...REPERTOIRE,
  ...LOCALES.flatMap((locale) => BASE_PATHS.map((path) => (path === "/" ? `/${locale}` : `/${locale}${path}`))),
];
