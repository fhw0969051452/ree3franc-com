import { describe, expect, it } from "vitest";
import {
  getButtonStyle,
  normalizeButtonPage,
  readButtonAppearance,
  updateButtonAppearance,
} from "@/lib/buttonAppearance";

describe("button appearance preferences", () => {
  it("persists the restored pearl RGB finish without replacing other finishes", () => {
    const saved = updateButtonAppearance(readButtonAppearance(null), "pearl-rgb", "site", "/");
    expect(readButtonAppearance(JSON.stringify(saved)).site).toBe("pearl-rgb");
    expect(getButtonStyle(saved, "/prochainement")).toBe("pearl-rgb");
  });
  it("defaults to pearl and normalizes route paths", () => {
    const appearance = readButtonAppearance(null);
    expect(getButtonStyle(appearance, "/")).toBe("pearl");
    expect(normalizeButtonPage("/magasin///")).toBe("/magasin");
  });

  it("keeps page overrides isolated from the site-wide style", () => {
    const appearance = updateButtonAppearance(
      readButtonAppearance(null),
      "multicolor",
      "page",
      "/magasin/",
    );
    expect(getButtonStyle(appearance, "/magasin")).toBe("multicolor");
    expect(getButtonStyle(appearance, "/actus")).toBe("pearl");
  });

  it("supports the white-button and black-text finish on a single page", () => {
    const appearance = updateButtonAppearance(
      readButtonAppearance(null),
      "white",
      "page",
      "/magasin",
    );
    expect(getButtonStyle(appearance, "/magasin")).toBe("white");
    expect(getButtonStyle(appearance, "/actus")).toBe("pearl");
  });

  it("applies a site-wide change and clears obsolete page overrides", () => {
    const withOverride = updateButtonAppearance(
      readButtonAppearance(null),
      "multicolor",
      "page",
      "/magasin",
    );
    const siteWide = updateButtonAppearance(withOverride, "pearl", "site", "/actus");
    expect(siteWide).toEqual({ site: "pearl", pages: {} });
    expect(getButtonStyle(siteWide, "/magasin")).toBe("pearl");
  });

  it("ignores invalid saved values", () => {
    const appearance = readButtonAppearance(JSON.stringify({
      site: "invalid",
      pages: { "/magasin": "rainbow", "/actus": "multicolor" },
    }));
    expect(appearance).toEqual({ site: "pearl", pages: { "/actus": "multicolor" } });
  });
});
