import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Lecteur flottant : seulement l'image des loups et les 3 vidéos fournies.
 * Les anciennes vidéos quittent le lecteur mais restent dans le panneau des fonds.
 */
describe("médias du lecteur flottant", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });

  it("garde l'image des loups et ajoute les 3 nouvelles vidéos, rien d'autre", async () => {
    const lib = await import("@/lib/footerBannerMedia");
    const items = lib.getBannerMediaState().items;
    expect(items.map(item => item.id)).toEqual(["default-video", "player-lion-samourai", "player-heroine-ville", "player-ecureuil-neon"]);
    expect(items[0]).toMatchObject({ kind: "image", name: "Loups nacrés" });
  });

  it("retire les anciennes vidéos d'un appareil qui les avait en mémoire, sans toucher aux envois admin", async () => {
    localStorage.setItem("central20158.banner-media.shared.v7", JSON.stringify({
      items: [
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
    expect(ids).toEqual(["default-video", "player-lion-samourai", "player-heroine-ville", "player-ecureuil-neon", "123-abc.mp4"]);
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
