import { useEffect, useState } from "react";

// État partagé de la bannière d'avant-plan (images et vidéos au centre de l'accueil).
// Masquée seule après 10 s ; fermée à la main, elle le reste jusqu'au bouton de retour.
// Une fois masquée, le ruban d'arrière-plan reprend sa séquence à la même position.
export const FOREGROUND_BANNER_EVENT = "central:foreground-banner";
export const FOREGROUND_AUTO_HIDE_MS = 10000;
export const FOREGROUND_WIDTH_MIN = 30;
export const FOREGROUND_WIDTH_MAX = 95;
export const FOREGROUND_WIDTH_STEP = 5;
export const FOREGROUND_WIDTH_AUTO_VALUE = 78;

const HIDDEN_KEY = "central:foreground-banner:hidden:v1";
const WIDTH_KEY = "central:foreground-banner:width:v1";
const OFFSET_KEY = "central:foreground-banner:offset:v1";

export type ForegroundOffset = { x: number; y: number };

let autoHidden = false;
let autoDone = false;
let autoTimer: number | undefined;
let cursor = 0;
let cursorSource: "banner" | "ribbon" = "banner";
// Valeurs en cours de glissement : visibles tout de suite, enregistrées au relâchement.
let live: { width?: number; offset?: ForegroundOffset } = {};

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* stockage optionnel : l'état reste valable pour la session */
  }
};

const emit = () => window.dispatchEvent(new Event(FOREGROUND_BANNER_EVENT));

const clearAutoTimer = () => {
  if (autoTimer !== undefined) window.clearTimeout(autoTimer);
  autoTimer = undefined;
};

/** Quitter l'accueil avant la fin du délai annule le masquage ; il reprendra au retour. */
export const cancelForegroundAutoHide = () => clearAutoTimer();

/** Dès que la personne manipule la bannière, elle ne se masque plus d'elle-même cette fois-ci. */
export const keepForegroundBanner = () => {
  clearAutoTimer();
  autoDone = true;
};

export const isForegroundBannerHidden = () => autoHidden || read(HIDDEN_KEY) === "1";

/** Lance le compte à rebours une seule fois par session, jamais après un choix manuel. */
export const scheduleForegroundAutoHide = () => {
  if (autoDone || autoTimer !== undefined || isForegroundBannerHidden()) return;
  autoTimer = window.setTimeout(() => {
    autoTimer = undefined;
    autoDone = true;
    autoHidden = true;
    emit();
  }, FOREGROUND_AUTO_HIDE_MS);
};

export const hideForegroundBanner = () => {
  clearAutoTimer();
  autoDone = true;
  autoHidden = false;
  write(HIDDEN_KEY, "1");
  emit();
};

export const showForegroundBanner = () => {
  clearAutoTimer();
  autoDone = true;
  autoHidden = false;
  write(HIDDEN_KEY, "0");
  emit();
};

export const clampForegroundWidth = (value: number) =>
  Math.min(FOREGROUND_WIDTH_MAX, Math.max(FOREGROUND_WIDTH_MIN, Math.round(value)));

/** Largeur en vw ; null garde la taille naturelle d'origine. */
export const getForegroundBannerWidth = (): number | null => {
  if (live.width !== undefined) return live.width;
  const raw = read(WIDTH_KEY);
  if (raw === null) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? clampForegroundWidth(value) : null;
};

export const setForegroundBannerWidth = (width: number | null) => {
  live = { ...live, width: undefined };
  write(WIDTH_KEY, width === null ? null : String(clampForegroundWidth(width)));
  emit();
};

/** Décalage de la bannière par rapport à sa place centrale, en pixels. */
export const getForegroundBannerOffset = (): ForegroundOffset => {
  if (live.offset) return live.offset;
  try {
    const parsed = JSON.parse(read(OFFSET_KEY) || "null");
    if (parsed && Number.isFinite(parsed.x) && Number.isFinite(parsed.y)) return { x: parsed.x, y: parsed.y };
  } catch {
    /* décalage illisible : on revient au centre */
  }
  return { x: 0, y: 0 };
};

/** Pendant un glissement `persist` vaut false ; au relâchement, true enregistre la taille et la place. */
export const setForegroundBannerLayout = (layout: { width?: number; offset?: ForegroundOffset }, persist: boolean) => {
  const next = {
    width: layout.width === undefined ? live.width : clampForegroundWidth(layout.width),
    offset: layout.offset ?? live.offset,
  };
  if (persist) {
    live = {};
    if (next.width !== undefined) write(WIDTH_KEY, String(next.width));
    if (next.offset) write(OFFSET_KEY, JSON.stringify(next.offset));
  } else {
    live = next;
  }
  emit();
};

/** Position dans la séquence, transmise de la bannière au ruban et inversement. */
export const getForegroundCursor = () => cursor;
export const setForegroundCursor = (index: number, source: "banner" | "ribbon" = "banner") => {
  cursor = Math.max(0, index);
  cursorSource = source;
};

/** La bannière reprend après la vidéo que le ruban lit déjà, sinon là où elle s'était arrêtée. */
export const getForegroundResumeIndex = () => (cursorSource === "ribbon" ? cursor + 1 : cursor);

/** Le ruban démarre après la vidéo que la bannière affichait : celle-là a déjà été vue. */
export const getForegroundTakeoverStart = () => cursor + 1;

export const resetForegroundBannerSession = () => {
  clearAutoTimer();
  autoHidden = false;
  autoDone = false;
  cursor = 0;
  cursorSource = "banner";
  live = {};
};

export function useForegroundBanner() {
  const snapshot = () => ({ hidden: isForegroundBannerHidden(), width: getForegroundBannerWidth(), offset: getForegroundBannerOffset() });
  const [state, setState] = useState(snapshot);
  useEffect(() => {
    const sync = () => setState(snapshot());
    window.addEventListener(FOREGROUND_BANNER_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(FOREGROUND_BANNER_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return state;
}
