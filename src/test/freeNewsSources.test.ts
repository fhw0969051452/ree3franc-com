import { describe, expect, it } from "vitest";
// @ts-ignore offline script
import { extractArticle, parseFeed } from "../../scripts/lib/free-news-sources.mjs";

describe("public article extraction", () => {
  it("keeps text beyond 9000 characters", () => {
    const paragraph = "Un paragraphe editorial complet et accessible au lecteur. ".repeat(200);
    expect(extractArticle(`<article><p>${paragraph}</p></article>`).text.length).toBeGreaterThan(9000);
  });
  it("reads Atom feeds as well as RSS", () => {
    const result = parseFeed('<feed><entry><title>Article Nature</title><link href="https://example.org/nature"/><summary>Une nouvelle découverte</summary><published>2026-12-08</published></entry></feed>', "Nature");
    expect(result[0].link).toBe("https://example.org/nature");
    expect(result[0].content).toBe("Une nouvelle découverte");
  });
});