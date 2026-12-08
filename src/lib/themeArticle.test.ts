import { describe, expect, it } from "vitest";
import { hasCompleteThemeArticle } from "./themeArticle";

describe("theme article reading", () => {
  it("keeps external access for an incomplete article even with a long summary", () => {
    expect(hasCompleteThemeArticle({ content: "résumé ".repeat(500), content_complete: false })).toBe(false);
  });
  it("allows complete imported text to be read locally", () => {
    expect(hasCompleteThemeArticle({ content: "Texte intégral importé", content_complete: true })).toBe(true);
  });
});