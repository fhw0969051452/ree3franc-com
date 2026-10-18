/**
 * Reprise unique de la lecture des médias : d'anciennes préférences enregistrées
 * (plans masqués, lecture tranquille, pause, défilement manuel de la bannière)
 * pouvaient bloquer la bannière flottante et les images du premier plan.
 * Ce module s'exécute une seule fois par appareil, avant le chargement du site ;
 * le visiteur peut ensuite remettre ses pauses comme il le souhaite.
 * Version v2 : la lecture des fonds (arrière-plan et avant-plan) est désormais
 * en pause par défaut ; l'ancien reset forçait la lecture au démarrage.
 */
const DONE_KEY = "central20158.media-resume.v2";

try {
  if (typeof window !== "undefined" && localStorage.getItem(DONE_KEY) !== "done") {
    localStorage.removeItem("central:hide-center-slideshow");
    localStorage.removeItem("central:hide-border-slideshow");
    localStorage.removeItem("central:background-playback:v3");

    const prefsKey = "central20158.media-preferences.v1";
    const prefs = JSON.parse(localStorage.getItem(prefsKey) || "null");
    if (prefs && typeof prefs === "object") localStorage.setItem(prefsKey, JSON.stringify({ ...prefs, tranquil: false }));

    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !/^central:border-backgrounds:v1:[^:]+$/.test(key)) continue;
      const settings = JSON.parse(localStorage.getItem(key) || "null");
      if (settings && typeof settings === "object") {
        localStorage.setItem(key, JSON.stringify({ ...settings, playing: false, mode: settings.mode === "hidden" ? "edges" : settings.mode }));
      }
    }

    const bannerKey = "central20158.banner-media.shared.v7";
    const banner = JSON.parse(localStorage.getItem(bannerKey) || "null");
    if (banner && typeof banner === "object") localStorage.setItem(bannerKey, JSON.stringify({ ...banner, auto: true }));
    localStorage.setItem("central20158.banner-media.index.v2", "0");

    localStorage.setItem(DONE_KEY, "done");
  }
} catch {
  /* stockage indisponible : rien à reprendre */
}

export {};
