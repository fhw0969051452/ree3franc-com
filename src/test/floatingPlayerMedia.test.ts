import { beforeEach, describe, expect, it, vi } from "vitest";
import bannerMedia from "../../supabase/functions/_shared/bannerMedia.json";
import retiredWolfArtwork from "@/assets/player/wolves-glass-player.jpg.asset.json";

const images = bannerMedia.media.filter(({ kind }) => kind === "image");
const newImages = [1, 2, 3, 4, 5].map(n => `player-image-2612-${n}`);

/**
 * La bannière garde son image d'ouverture, puis lit ses clips intégrés et les médias Drive.
 * Les anciens clips retirés restent disponibles dans le panneau des fonds.
 */
describe("médias du lecteur flottant", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });

  it("garde un fond neutre en tête et retire l’image du loup des listes mémorisées", async () => {
    const lib = await import("@/lib/footerBannerMedia");
    const items = lib.getBannerMediaState().items;
    expect(items.map(item => item.id)).toEqual([
      "default-video",
      'banner-relique-glace',
      "banner-image-0612-1",
      "banner-image-0612-2",
      ...newImages,
    ]);
    expect(items[0]).toMatchObject({ kind: "image", name: "Fond neutre" });
    expect(items[0].url).toBeUndefined();
    expect(items.some(({ url }) => url === retiredWolfArtwork.url)).toBe(false);
    expect(items.slice(16).every(({ kind }) => kind === "image")).toBe(true);
    // Les images titrées « yinwinwlo / Tokyo Squad » ne reviennent jamais dans la bannière.
    expect(items.some(({ url }) => url?.startsWith("/media/banner/"))).toBe(false);

    const { BANNER_AUDIO_TRACKS } = await import("@/lib/footerBannerMedia");
    expect(BANNER_AUDIO_TRACKS).toHaveLength(1);
    expect(BANNER_AUDIO_TRACKS.every(({ url, id }) => url === `/audio/banner/${encodeURIComponent(id)}.mp3`)).toBe(true);
    expect(BANNER_AUDIO_TRACKS.every(({ url }) => url.startsWith("/audio/banner/"))).toBe(true);
  });

  it("retire les anciennes vidéos d'un appareil qui les avait en mémoire, sans toucher aux envois admin", async () => {
    localStorage.setItem("central20158.banner-media.shared.v8", JSON.stringify({
      items: [
        { id: `banner-drive-${images[0].id}`, kind: "image", name: "old", url: `/media/banner/${images[0].publicFile}` },
        { id: "default-video", kind: "image", name: "Loups nacrés", url: "/x.jpg" },
        { id: "banner-drive-d001", kind: "video", name: "d001.mp4", url: "/media/drive-mix/d001.mp4" },
        { id: "banner-import-20", kind: "video", name: "old.webm", url: "/old.webm" },
        { id: "banner-5865856868638", kind: "video", name: "clip.webm", url: "/clip.webm" },
        { id: "123-abc.mp4", kind: "video", name: "envoi.mp4", path: "123-abc.mp4" },
      ],
      auto: true,
    }));
    const lib = await import("@/lib/footerBannerMedia");
    const ids = lib.getBannerMediaState().items.map(item => item.id);
    expect(ids).toEqual([
      "default-video",
      'banner-relique-glace',
      "banner-image-0612-1",
      "banner-image-0612-2",
      ...newImages,
      "123-abc.mp4",
    ]);
  });

  it("déplace les vidéos retirées le 1er décembre dans le panneau des fonds", async () => {
    const { BACKGROUND_VIDEOS } = await import("@/lib/backgroundVideos");
    const lib = await import("@/lib/footerBannerMedia");
    const urls = new Set(BACKGROUND_VIDEOS.map(v => v.url));
    const playerUrls = new Set(lib.getBannerMediaState().items.map(i => i.url));
    for (const clip of [...lib.RETIRED_PLAYER_CLIPS, ...lib.RETIRED_DRIVE_BANNER_VIDEOS]) {
      expect(urls.has(clip.url!)).toBe(true);
      expect(playerUrls.has(clip.url)).toBe(false);
    }
  });

  it("conserve les anciennes vidéos du lecteur dans le panneau des fonds", async () => {
    const { BACKGROUND_VIDEOS } = await import("@/lib/backgroundVideos");
    const { additionalFloatingVideos } = await import("@/lib/additionalFloatingVideos");
    const { MIX_BANNER } = await import("@/lib/mixedVideos");
    const { DRIVE_MIX_VIDEOS } = await import("@/lib/driveMixVideos");
    const { importedBackgroundVideos } = await import("@/lib/importedBackgroundVideos");
    const urls = new Set(BACKGROUND_VIDEOS.map(item => item.url));
    for (const clip of [...additionalFloatingVideos, ...MIX_BANNER, ...DRIVE_MIX_VIDEOS, ...importedBackgroundVideos]) {
      expect(urls.has(clip.url)).toBe(true);
    }
  });
});
