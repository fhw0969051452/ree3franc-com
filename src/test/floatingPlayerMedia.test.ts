import { beforeEach, describe, expect, it, vi } from "vitest";
import bannerMedia from "../../supabase/functions/_shared/bannerMedia.json";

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

  it("retire les loups et conserve les clips et images de la bannière", async () => {
    const lib = await import("@/lib/footerBannerMedia");
    const items = lib.getBannerMediaState().items;
    expect(items.every(item => item.kind === "video")).toBe(true);
    expect(lib.BANNER_AUDIO_TRACKS).toEqual([]);
    expect(items.map(item => item.id)).toEqual([
      "banner-connexion-background-v2",
      "banner-connexion-background-v1",
      'banner-relique-glace',
    ]);
    expect(items.some(item => item.id === "default-video" || item.name === "Loups nacrés")).toBe(false);
    expect(items.slice(16).every(({ kind }) => kind === "image")).toBe(true);
    // Les images titrées « yinwinwlo / Tokyo Squad » ne reviennent jamais dans la bannière.
    expect(items.some(({ url }) => url?.startsWith("/media/banner/"))).toBe(false);

    const { BANNER_AUDIO_TRACKS } = await import("@/lib/footerBannerMedia");
    expect(BANNER_AUDIO_TRACKS.every(({ url, id }) => url === `/audio/banner/${id}.mp3`)).toBe(true);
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
    const cloned = { id: "old-wolf-copy", kind: "image" as const, name: "copie", url: lib.DEFAULT_BANNER_MEDIA.url };
    expect(lib.reconcileBuiltIns({ items: [cloned], auto: true }).items.some(item => item.url === cloned.url)).toBe(false);
    const ids = lib.getBannerMediaState().items.map(item => item.id);
    expect(ids).toEqual([
      "banner-connexion-background-v2",
      "banner-connexion-background-v1",
      'banner-relique-glace',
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

