import { describe, expect, it } from "vitest";
import { isTrailerFrame } from "@/lib/siteSound";
describe("exclusion du son pendant les bandes-annonces", () => {
  it("reconnaît les lecteurs de bandes-annonces", () => {
    expect(isTrailerFrame("https://www.youtube.com/embed/abc?autoplay=1")).toBe(true);
    expect(isTrailerFrame("https://www.youtube-nocookie.com/embed/abc")).toBe(true);
    expect(isTrailerFrame("https://example.com/page")).toBe(false);
  });
});
