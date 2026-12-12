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

  it("propose les deux vidéos de connexion dans la bannière flottante", async () => {
    const lib = await import("@/lib/footerBannerMedia");
    const items = lib.getBannerMediaState().items;
    expect(items).toContainEqual(expect.objectContaining({
      id: "banner-connexion-background-v1",
      kind: "video",
      url: "/media/connexion/connexion-background-v1.mp4",
    }));
    expect(items).toContainEqual(expect.objectContaining({
      id: "banner-connexion-background-v2",
      kind: "video",
      url: "/media/connexion/connexion-background-v2.mp4",
    }));
  });

  it("retire cette vidéo d'un appareil qui l'avait en mémoire", async () => {
    localStorage.setItem("central20158.banner-media.shared.v7", JSON.stringify({
      items: [
        { id: "default-video", kind: "video", name: "Vidéo d'origine", url: "/footer-banner-background.webm" },
        { id: "banner-import-32", kind: "video", name: "4656766896.webm", url: loginClip.url },
      ],
      auto: true,
    }));
    const lib = await import("@/lib/footerBannerMedia");
    const items = lib.getBannerMediaState().items;
    expect(items.some(item => item.url === loginClip.url)).toBe(false);
    expect(items.some(item => item.id === "banner-import-32")).toBe(false);
  });
  it("remplace l’ancien visuel par Loups nacrés même dans une liste mémorisée", async () => {
    localStorage.setItem("central20158.banner-media.shared.v7", JSON.stringify({
      items: [{ id: "default-video", kind: "video", name: "ancien", url: "/footer-banner-background.webm" }], auto: true,
    }));
    const artwork = await import("@/assets/player/wolves-glass-player.jpg.asset.json");
    const lib = await import("@/lib/footerBannerMedia");
    expect(lib.getBannerMediaState().items.find(item => item.id === "default-video")).toEqual({
      id: "default-video", kind: "image", name: "Loups nacrés", url: artwork.default.url,
    });
    expect(lib.getBannerMediaState().items.some(item => item.url?.startsWith("/footer-banner-background."))).toBe(false);
  });
});
