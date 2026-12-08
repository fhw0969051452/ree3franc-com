import { describe, expect, it } from "vitest";
import { dailyRedistribution, isUpcoming, type ShowcaseArticle } from "@/lib/actusRotation";

const now = Date.parse("2026-12-08T12:00:00Z");
const make = (slug: string, title: string, daysAgo: number): ShowcaseArticle => ({ slug, title, summary: "", content: "", image: null, source: "s", date: new Date(now - daysAgo * 86400000).toISOString() });
const list = [make("old1", "Bilan", 40), make("new", "Interview", 1), make("soon", "Saison 2 annoncée", 2), ...Array.from({ length: 20 }, (_, i) => make(`a${i}`, `Archive ${i}`, 30 + i))];

describe("Actus daily redistribution", () => {
  it("puts recent upcoming news first, then recent news", () => {
    const out = dailyRedistribution(list, "2026-12-08", now);
    expect(out.slice(0, 2).map((a) => a.slug)).toEqual(["soon", "new"]);
  });
  it("keeps every archived article and varies the archive order per day", () => {
    const a = dailyRedistribution(list, "2026-12-08", now);
    const b = dailyRedistribution(list, "2026-12-09", now);
    expect(a).toHaveLength(list.length);
    expect(a.slice(2).map((x) => x.slug)).not.toEqual(b.slice(2).map((x) => x.slug));
  });
  it("detects upcoming news", () => expect(isUpcoming({ title: "Sortie en avril 2027", summary: "" })).toBe(true));
});
