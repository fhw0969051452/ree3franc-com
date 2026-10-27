import { describe, it, expect } from "vitest";
import { DEFAULT_SEARCH_IMAGE, TRAILER_CARD_IMAGE, trailerSearchImage } from "@/lib/searchMedia";
import asset from "@/assets/search/central-search-default.png.asset.json";

describe("Search media defaults", () => {
  it("uses the uploaded image for generic search previews", () => {
    expect(DEFAULT_SEARCH_IMAGE).toBe(`https://animeofficiel.com${asset.url}`);
    expect(trailerSearchImage("")).toBe(TRAILER_CARD_IMAGE);
  });
  it("always exposes the menu-logo card for trailers in search results", () => {
    expect(trailerSearchImage("https://example.com/film-poster.jpg")).toBe(TRAILER_CARD_IMAGE);
  });
});