/**
 * Reprise unique de la lecture des médias : d'anciennes préférences enregistrées
 * (plans masqués, lecture tranquille, pause, défilement manuel de la bannière)
 * pouvaient bloquer la bannière flottante et les images du premier plan.
 * Ce module s'exécute une seule fois par appareil, avant le chargement du site ;
 * le visiteur peut ensuite remettre ses pauses comme il le souhaite.
 * Version v3 : le ruban d'avant-plan est masqué par défaut et le grand fond
 * reste figé ; la bannière flottante n'est pas touchée.
 */
const DONE_KEY = "central20158.media-resume.v4";

try {
  if (typeof window !== "undefined" && localStorage.getItem(DONE_KEY) !== "done") {
    localStorage.removeItem("central:hide-center-slideshow");
    localStorage.removeItem("central:hide-border-slideshow");
    localStorage.removeItem("central:background-playback:v3");
    localStorage.removeItem("lovanet:background-video");
    localStorage.removeItem("lovanet:background-video-pages");

    const prefsKey = "central20158.media-preferences.v1";
    const prefs = JSON.parse(localStorage.getItem(prefsKey) || "null");
    if (prefs && typeof prefs === "object") localStorage.setItem(prefsKey, JSON.stringify({ ...prefs, tranquil: false }));

    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !/^central:border-backgrounds:v1:[^:]+$/.test(key)) continue;
      const settings = JSON.parse(localStorage.getItem(key) || "null");
      if (settings && typeof settings === "object") {
        localStorage.setItem(key, JSON.stringify({ ...settings, playing: false, mode: "hidden" }));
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

// v5 (10/11/2026) : le diaporama de fond démarre seul dès l'ouverture. Les anciennes
// pauses enregistrées quand la pause était le réglage par défaut sont effacées une fois ;
// une pause demandée ensuite par le visiteur reste respectée.
const AUTOPLAY_KEY = "central20158.background-autoplay.v5";
try {
  if (typeof window !== "undefined" && localStorage.getItem(AUTOPLAY_KEY) !== "done") {
    localStorage.removeItem("central:background-playback:v3");
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !/^central:border-backgrounds:v1:[^:]+$/.test(key)) continue;
      const settings = JSON.parse(localStorage.getItem(key) || "null");
      if (settings && typeof settings === "object") localStorage.setItem(key, JSON.stringify({ ...settings, playing: true }));
    }
    localStorage.setItem(AUTOPLAY_KEY, "done");
  }
} catch {
  /* stockage indisponible : lecture automatique par défaut */
}

export {};
