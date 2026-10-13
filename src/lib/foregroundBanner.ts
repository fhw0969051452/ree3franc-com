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

let autoHidden = false;
let autoDone = false;
let autoTimer: number | undefined;
let cursor = 0;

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
  const raw = read(WIDTH_KEY);
  if (raw === null) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? clampForegroundWidth(value) : null;
};

export const setForegroundBannerWidth = (width: number | null) => {
  write(WIDTH_KEY, width === null ? null : String(clampForegroundWidth(width)));
  emit();
};

/** Position dans la séquence, transmise de la bannière au ruban et inversement. */
export const getForegroundCursor = () => cursor;
export const setForegroundCursor = (index: number) => {
  cursor = Math.max(0, index);
};

export const resetForegroundBannerSession = () => {
  clearAutoTimer();
  autoHidden = false;
  autoDone = false;
  cursor = 0;
};

export function useForegroundBanner() {
  const snapshot = () => ({ hidden: isForegroundBannerHidden(), width: getForegroundBannerWidth() });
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
