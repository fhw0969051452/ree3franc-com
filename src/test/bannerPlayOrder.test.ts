import { beforeEach, describe, expect, it, vi } from "vitest";
import replacement from "@/assets/player/stellar-walker.mp4.asset.json";
import oldWalker from "@/assets/player/banner-scene-0612-01.mp4.asset.json";

/**
 * La bannière flottante lit les médias dans un ordre aléatoire non répétitif :
 * chaque média passe une fois par cycle, sans répétition, et un nouveau tirage
 * ne remet jamais le média courant en tête.
 */
describe("ordre de lecture aléatoire de la bannière flottante", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });

  it("fait passer chaque média une fois avant de tirer un nouvel ordre", async () => {
    const lib = await import("@/lib/footerBannerMedia");
    const total = lib.getBannerMediaState().items.length;
    expect(total).toBeGreaterThan(1);
    const seen: string[] = [];
    for (let i = 0; i < total; i++) {
      const state = lib.getBannerMediaState();
      seen.push(state.items[state.index].id);
      lib.stepBannerMedia(1);
    }
    expect(new Set(seen).size).toBe(total);
    const after = lib.getBannerMediaState();
    expect(after.items[after.index].id).not.toBe(seen[seen.length - 1]);
  });

  it("revient au média précédent sans sauter d'étape", async () => {
    const lib = await import("@/lib/footerBannerMedia");
    const before = lib.getBannerMediaState().index;
    lib.stepBannerMedia(1);
    expect(lib.getBannerMediaState().index).not.toBe(before);
    lib.stepBannerMedia(-1);
    expect(lib.getBannerMediaState().index).toBe(before);
  });
  it("affiche les images pendant 30 secondes", async () => {
    const lib = await import("@/lib/footerBannerMedia");
    expect(lib.BANNER_IMAGE_DURATION_MS).toBe(30_000);
  });
  it("remplace le personnage dans la bannière sans restaurer son ancien fichier", async () => {
    const lib = await import("@/lib/footerBannerMedia");
    const items = lib.reconcileBuiltIns({ auto: true, items: [{ id: "old-walker-alias", kind: "video", name: "old", url: oldWalker.url }] }).items;
    expect(items.find(item => item.id === "banner-scene-0612-1")?.url).toBe(replacement.url);
    expect(items.some(item => item.url === oldWalker.url)).toBe(false);
  });
  it("sépare chaque image par une vidéo, y compris entre deux cycles", async () => {
    const lib = await import("@/lib/footerBannerMedia");
    const total = lib.getBannerMediaState().items.length;
    let previous: string | undefined;
    for (let i = 0; i < total * 3; i++) {
      const state = lib.getBannerMediaState();
      const kind = state.items[state.index].kind;
      expect(previous === "image" && kind === "image").toBe(false);
      previous = kind;
      lib.stepBannerMedia(1);
    }
  });
  it("les projections ne changent pas le média principal ni son ordre", async () => {
    const lib = await import("@/lib/footerBannerMedia");
    const state = lib.getBannerMediaState();
    const image = state.items.findIndex(item => item.kind === "image");
    lib.setBannerMediaIndex(image);
    const next = lib.peekNextBannerMedia()?.id;
    for (let i = 0; i < state.items.length; i++) {
      expect(lib.pickMultiVideos(3).every(item => item.kind === "video")).toBe(true);
      expect(lib.getBannerMediaState().index).toBe(image);
      expect(lib.peekNextBannerMedia()?.id).toBe(next);
    }
  });
});
