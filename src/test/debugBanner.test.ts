import { beforeEach, describe, expect, it, vi } from "vitest";

describe("debug cycle bannière", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });

  it("affiche la séquence de lecture", async () => {
    const lib = await import("@/lib/footerBannerMedia");
    const total = lib.getBannerMediaState().items.length;
    const seen: string[] = [];
    for (let i = 0; i < total; i++) {
      const state = lib.getBannerMediaState();
      seen.push(state.items[state.index].id);
      lib.stepBannerMedia(1);
    }
    const counts = new Map<string, number>();
    for (const id of seen) counts.set(id, (counts.get(id) ?? 0) + 1);
    const dupes = [...counts.entries()].filter(([, n]) => n > 1);
    console.log("total:", total, "seen:", seen.length, "uniques:", counts.size, "dupes:", JSON.stringify(dupes.slice(0, 15)));
    expect(true).toBe(true);
  });
});
