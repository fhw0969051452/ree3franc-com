import { MOMENTS_FROM_SLIDESHOW, GENERATED_BACKGROUND_SCENES } from "@/lib/generatedBackgroundScenes";
import { RETIRED_FROM_PLAYER, FORMER_PLAYER_CLIPS, PLAYER_CLIPS } from "@/lib/footerBannerMedia";

import { RETIRED_SELECTION_BACKDROP } from "@/lib/selectionBannerMedia";
import archiveUrls from "@/data/momentsArchive.json";

const archivePointers = import.meta.glob<{ url: string }>("@/assets/moments-archive/*.mp4.asset.json", { eager: true, import: "default" });

export type MomentsVideo = { id: string; name: string; description: string; url: string; poster?: string };

const SITE = "Central 20158 · gtgwhte.com";
const ADJ = ["Néon", "Nacré", "Stellaire", "Nocturne", "Prismatique", "Urbain", "Céleste", "Électrique", "Aurore", "Cristal"];
const NOUN = ["Envol", "Parade", "Écho", "Odyssée", "Rêverie", "Horizon", "Pulsation", "Mirage", "Sillage", "Lueur"];

const isVideo = (url: string) => /\.(mp4|webm|mov)(\?|$)/i.test(url);

/** Vidéos retirées du diaporama et de la bannière flottante, rejouées dans les cartes de Moments. */
type Raw = { id: string; name: string; url: string; poster?: string };
export function buildMomentsVideos(extra: Raw[] = []): MomentsVideo[] {
  const seen = new Set<string>();
  const raw: Raw[] = [
    ...MOMENTS_FROM_SLIDESHOW,
    ...FORMER_PLAYER_CLIPS.map((c) => ({ id: c.id, name: c.name.startsWith("Clip ") ? "" : c.name, url: c.url!, poster: undefined as string | undefined })),
    ...[...archiveUrls, ...Object.values(archivePointers).map((p) => p.url)].map((url, i) => ({ id: `moment-archive-${i + 1}`, name: "", url, poster: undefined as string | undefined })),
    ...RETIRED_FROM_PLAYER.filter((c): c is { id: string | undefined; url: string } => Boolean(c.url) && isVideo(c.url!))
      .map((c, i) => ({ id: c.id ?? `moment-${i}`, name: "", url: c.url, poster: undefined as string | undefined })),
    ...RETIRED_SELECTION_BACKDROP,
    ...extra,
  ];
  const active = new Set([...GENERATED_BACKGROUND_SCENES, ...PLAYER_CLIPS].map((c) => c.url));
  return raw.filter((v) => v.url && !active.has(v.url) && !seen.has(v.url) && seen.add(v.url)).map((v, i) => {
    const title = v.name || `${ADJ[i % ADJ.length]} ${NOUN[Math.floor(i / ADJ.length) % NOUN.length]}`;
    const name = `${title} — Moment n°${String(i + 1).padStart(2, "0")} | ${SITE}`;
    return { id: v.id, url: v.url, poster: v.poster, name,
      description: `${title} : vidéo originale complète de la page Moments de Central 20158 sur gtgwhte.com, ambiance animée néon et pop culture.` };
  });
}

export const MOMENTS_VIDEOS: MomentsVideo[] = buildMomentsVideos();
