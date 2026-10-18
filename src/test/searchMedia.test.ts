import { describe, it, expect } from "vitest";
import { DEFAULT_SEARCH_IMAGE, trailerSearchImage } from "@/lib/searchMedia";
import asset from "@/assets/search/central-search-default.png.asset.json";

describe("Search media defaults", () => {
  it("uses the uploaded image for generic search previews", () => {
    expect(DEFAULT_SEARCH_IMAGE).toBe(`https://ree-3.com${asset.url}`);
    expect(trailerSearchImage("")).toBe(DEFAULT_SEARCH_IMAGE);
  });
  it("preserves a trailer's own poster rather than misrepresenting its content", () => {
    expect(trailerSearchImage("https://example.com/film-poster.jpg")).toBe("https://example.com/film-poster.jpg");
  });
});