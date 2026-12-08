import { describe, it, expect } from "vitest";
// @ts-ignore
import { validateCatalogue, selectThemeArticles, similar, THEME_ARTICLE_TARGET } from "../../scripts/lib/theme-news.mjs";
import cat from "../../scripts/data/news-theme-sources.json";
describe("themed news sources", () => {
  it("collects 200 articles rather than one per keyword", () => {
    const theme = { id: "sport", keywords: ["match"], sources: [{ name: "A" }] };
    const articles = Array.from({ length: 250 }, (_, i) => ({ title: `Match unique${i}`, link: `https://a.test/${i}`, description: "" }));
    expect(THEME_ARTICLE_TARGET).toBe(200);
    expect(selectThemeArticles(theme, { A: articles }, [], 0)).toHaveLength(200);
  });
  it("never reuses a source across themes or Actus sources", () => expect(() => validateCatalogue(cat)).not.toThrow());
  it("rejects a source shared by two themes", () => {
    const bad = { excludedHosts: [], themes: [{ id: "a", sources: [{ name: "X", url: "https://x.com/f" }] }, { id: "b", sources: [{ name: "Y", url: "https://x.com/g" }] }] };
    expect(() => validateCatalogue(bad)).toThrow();
  });
  it("keeps archived identities out of new draws without replacing them", () => {
    const archived = { title: "Film original historique", link: "old", description: "" };
    const kept = [archived];
    const theme = { id: "cinema", keywords: ["film"], sources: [{ name: "A" }] };
    const fresh = selectThemeArticles(theme, { A: [archived, { title: "Film nouveaute exceptionnelle", link: "new", description: "" }] }, kept);
    expect(fresh.map((a: any) => a.link)).toEqual(["new"]);
    expect(kept[0]).toEqual(archived);
  });
  it("uses a different source per keyword and skips similar articles", () => {
    const theme = { id: "t", keywords: ["film", "album"], sources: [{ name: "A" }, { name: "B" }] };
    const bySource = { A: [{ title: "Nouveau film album record", link: "a1", description: "" }], B: [{ title: "Nouveau film album record", link: "b1", description: "" }, { title: "Un album unique", link: "b2", description: "" }] };
    const out = selectThemeArticles(theme, bySource, [], 0);
    expect(out.map((o: any) => o.link)).toEqual(["a1", "b2"]);
    expect(similar("Grand film de héros", "Grand film de héros annoncé")).toBe(true);
  });
});
