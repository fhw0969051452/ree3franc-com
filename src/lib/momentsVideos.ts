import { MOMENTS_FROM_SLIDESHOW } from "@/lib/generatedBackgroundScenes";
import { RETIRED_FROM_PLAYER, FORMER_PLAYER_CLIPS } from "@/lib/footerBannerMedia";

export type MomentsVideo = { id: string; name: string; description: string; url: string; poster?: string };

const SITE = "Central 20158 · gtgwhte.com";
const ADJ = ["Néon", "Nacré", "Stellaire", "Nocturne", "Prismatique", "Urbain", "Céleste", "Électrique", "Aurore", "Cristal"];
const NOUN = ["Envol", "Parade", "Écho", "Odyssée", "Rêverie", "Horizon", "Pulsation", "Mirage", "Sillage", "Lueur"];

const isVideo = (url: string) => /\.(mp4|webm|mov)(\?|$)/i.test(url);

/** Vidéos retirées du diaporama et de la bannière flottante, rejouées dans les cartes de Moments. */
export const MOMENTS_VIDEOS: MomentsVideo[] = (() => {
  const seen = new Set<string>();
  const raw = [
    ...MOMENTS_FROM_SLIDESHOW,
    ...FORMER_PLAYER_CLIPS.map((c) => ({ id: c.id, name: c.name.startsWith("Clip ") ? "" : c.name, url: c.url!, poster: undefined as string | undefined })),
    ...RETIRED_FROM_PLAYER.filter((c): c is { id: string | undefined; url: string } => Boolean(c.url) && isVideo(c.url!))
      .map((c, i) => ({ id: c.id ?? `moment-${i}`, name: "", url: c.url, poster: undefined as string | undefined })),
  ];
  return raw.filter((v) => !seen.has(v.url) && seen.add(v.url)).map((v, i) => {
    const title = v.name || `${ADJ[i % ADJ.length]} ${NOUN[Math.floor(i / ADJ.length) % NOUN.length]}`;
    const name = `${title} — Moment n°${String(i + 1).padStart(2, "0")} | ${SITE}`;
    return { id: v.id, url: v.url, poster: v.poster, name,
      description: `${title} : vidéo originale complète de la page Moments de Central 20158 sur gtgwhte.com, ambiance animée néon et pop culture.` };
  });
})();
