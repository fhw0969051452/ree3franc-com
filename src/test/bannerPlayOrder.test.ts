import { beforeEach, describe, expect, it, vi } from "vitest";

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
});
