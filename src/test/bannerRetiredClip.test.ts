import { beforeEach, describe, expect, it, vi } from "vitest";
import loginClip from "@/assets/background-imports/4656766896.webm.asset.json";

/**
 * La vidéo du panneau de connexion ne doit plus être lue dans la bannière
 * flottante, y compris sur les appareils qui l'avaient gardée en mémoire.
 */
describe("bannière flottante sans la vidéo du panneau de connexion", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });

  it("ne propose plus cette vidéo aux nouveaux visiteurs", async () => {
    const lib = await import("@/lib/footerBannerMedia");
    const items = lib.getBannerMediaState().items;
    expect(items.some(item => item.url === loginClip.url)).toBe(false);
    expect(items.some(item => item.id === "banner-import-32")).toBe(false);
    expect(items.length).toBeGreaterThan(1);
  });

  it("retire les deux vidéos de connexion du lecteur tout en les gardant dans les fonds", async () => {
    const lib = await import("@/lib/footerBannerMedia");
    const items = lib.getBannerMediaState().items;
    for (const clip of [
      { id: "banner-connexion-background-v1", url: "/media/connexion/connexion-background-v1.mp4" },
      { id: "banner-connexion-background-v2", url: "/media/connexion/connexion-background-v2.mp4" },
    ]) {
      expect(items.some(item => item.id === clip.id || item.url === clip.url)).toBe(false);
      expect(lib.RETIRED_PLAYER_CLIPS).toContainEqual(expect.objectContaining(clip));
    }
  });

  it("retire cette vidéo d'un appareil qui l'avait en mémoire", async () => {
    localStorage.setItem("central20158.banner-media.shared.v8", JSON.stringify({
      items: [
        { id: "default-video", kind: "video", name: "Vidéo d'origine", url: "/footer-banner-background.webm" },
        { id: "banner-import-32", kind: "video", name: "4656766896.webm", url: loginClip.url },
        { id: "banner-connexion-background-v1", kind: "video", name: "Connexion — néons 01", url: "/media/connexion/connexion-background-v1.mp4" },
        { id: "banner-connexion-background-v2", kind: "video", name: "Connexion — néons 02", url: "/media/connexion/connexion-background-v2.mp4" },
        { id: "uploaded-admin-clip.mp4", kind: "video", name: "uploaded-admin-clip.mp4", path: "uploaded-admin-clip.mp4" },
      ],
      auto: true,
    }));
    const lib = await import("@/lib/footerBannerMedia");
    const items = lib.getBannerMediaState().items;
    expect(items.some(item => item.url === loginClip.url)).toBe(false);
    expect(items.some(item => item.id === "banner-import-32")).toBe(false);
    expect(items.some(item => item.id === "banner-connexion-background-v1" || item.url === "/media/connexion/connexion-background-v1.mp4")).toBe(false);
    expect(items.some(item => item.id === "banner-connexion-background-v2" || item.url === "/media/connexion/connexion-background-v2.mp4")).toBe(false);
    expect(items.some(item => item.id === "uploaded-admin-clip.mp4")).toBe(true);
  });
  it("remplace l’ancien visuel par un fond neutre et retire l’image du loup des listes mémorisées", async () => {
    const retiredArtwork = await import("@/assets/player/wolves-glass-player.jpg.asset.json");
    localStorage.setItem("central20158.banner-media.shared.v7", JSON.stringify({
      items: [
        { id: "default-video", kind: "video", name: "ancien", url: "/footer-banner-background.webm" },
        { id: "legacy-wolf-artwork", kind: "image", name: "Loups nacrés", url: retiredArtwork.default.url },
      ], auto: true,
    }));
    const lib = await import("@/lib/footerBannerMedia");
    expect(lib.getBannerMediaState().items.find(item => item.id === "default-video")).toEqual({
      id: "default-video", kind: "image", name: "Fond neutre",
    });
    expect(lib.getBannerMediaState().items.some(item => item.url?.startsWith("/footer-banner-background."))).toBe(false);
    expect(lib.getBannerMediaState().items.some(item => item.url === retiredArtwork.default.url)).toBe(false);
  });
});
