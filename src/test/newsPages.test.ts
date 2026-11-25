import { describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mergeArticles, normalizeArticles, writeNewsPages } from "../../scripts/news-pages.mjs";

const item = { slug: "actualite-anime", title: "Actualité anime", content: "Un article complet. Un second paragraphe.", description: "Résumé court", source_path: "https://example.org/article", published_at: "2026-11-25T04:10:12.000Z" };
describe("Offline news articles", () => {
  it("preserves full content, source and original publication date", () => {
    const [article] = normalizeArticles([item]);
    expect(article.content).toBe("Un article complet. Un second paragraphe.");
    expect(article.sourceUrl).toBe("https://example.org/article");
    expect(article.date).toBe("2026-11-25T04:10:12.000Z");
  });
  it("never removes old articles when the upstream feed shrinks", () => {
    const before = normalizeArticles([item]);
    expect(mergeArticles(before, [])).toEqual(before);
  });
  it("deduplicates by original URL and retains the original slug and richer text", () => {
    const merged = mergeArticles([item], [{ ...item, slug: "nouveau-slug", content: "Court" }]);
    expect(merged).toHaveLength(1);
    expect(merged[0].slug).toBe("actualite-anime");
    expect(merged[0].content).toBe(item.content);
  });
  it("does not truncate a feed at 300 articles", () => {
    const items = Array.from({ length: 304 }, (_, i) => ({ ...item, slug: `article-${i}`, source_path: `https://example.org/${i}` }));
    expect(mergeArticles([], items)).toHaveLength(304);
  });
  it("rejects unsafe slugs and source URLs without inventing a publication date", () => {
    expect(normalizeArticles([{ ...item, slug: "../escape" }])).toEqual([]);
    const [article] = normalizeArticles([{ ...item, source_path: "javascript:alert(1)", published_at: "invalid" }]);
    expect(article.sourceUrl).toBe("");
    expect(article.date).toBeNull();
  });
  it("retains committed archive contents across offline generations", () => {
    const root = mkdtempSync(join(tmpdir(), "news-pages-"));
    try {
      const archive = join(root, "news.json");
      writeNewsPages([item], root, archive);
      writeNewsPages([], root, archive);
      expect(JSON.parse(readFileSync(archive, "utf8"))).toHaveLength(1);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
});