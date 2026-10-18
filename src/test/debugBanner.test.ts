import { describe, expect, it, vi } from "vitest";

describe("debug bannière", () => {
  it("affiche les doublons d'identifiants", async () => {
    vi.resetModules();
    const lib = await import("@/lib/footerBannerMedia");
    const items = lib.getBannerMediaState().items;
    const counts = new Map<string, number>();
    for (const m of items) counts.set(m.id, (counts.get(m.id) ?? 0) + 1);
    const dupes = [...counts.entries()].filter(([, n]) => n > 1);
    console.log("total:", items.length, "uniques:", counts.size, "dupes:", JSON.stringify(dupes));
    expect(true).toBe(true);
  });
});
