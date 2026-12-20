import { describe, expect, it } from "vitest";
import { automaticThemeId, DEFAULT_THEME_ID, NIGHT_THEME_ID, THEME_CATALOG } from "@/lib/legacyThemeCatalog";
import { SITE_AMBIENCES, selectDistinctAmbiences, applyLegacyAmbience, clearAmbienceTokens } from "@/lib/siteAmbiences";

describe("recovered ambience catalogue", () => {
  it("selects exactly 40 alternatives from the preserved legacy catalogue", () => {
    expect(SITE_AMBIENCES).toHaveLength(40);
    expect(new Set(SITE_AMBIENCES.map((t) => t.id)).size).toBe(40);
    expect(SITE_AMBIENCES.every((t) => THEME_CATALOG.includes(t))).toBe(true);
    expect(THEME_CATALOG.length).toBeGreaterThan(40);
  });
  it("keeps green and mint families out of the shared palettes and automatic defaults", () => {
    expect(THEME_CATALOG.some((theme) => /^(emerald|mint|lime)-/.test(theme.id))).toBe(false);
    expect(automaticThemeId(true)).toBe(DEFAULT_THEME_ID);
    expect(automaticThemeId(false)).toBe(NIGHT_THEME_ID);
    expect(THEME_CATALOG.some((theme) => theme.id === DEFAULT_THEME_ID)).toBe(true);
    expect(THEME_CATALOG.some((theme) => theme.id === NIGHT_THEME_ID)).toBe(true);
  });
  it("includes the light blue default palette", () => {
    const theme = THEME_CATALOG.find((item) => item.id === "azure-soft-glasswave");
    expect(theme).toBeDefined();
    expect(theme?.family).toBe("Azur");
  });
  it("keeps distinct full palettes including bright light blue and multiple families", () => {
    expect(new Set(SITE_AMBIENCES.map((t) => [t.primaryHex, t.accentHex, t.tertiaryHex, t.backgroundHex].join())).size).toBe(40);
    expect(SITE_AMBIENCES.some((t) => t.id === "glacier-vibrant-glasswave")).toBe(true);
    expect(new Set(SITE_AMBIENCES.map((t) => t.family)).size).toBeGreaterThanOrEqual(12);
    expect(selectDistinctAmbiences(THEME_CATALOG, 40).map((t) => t.id)).toEqual(SITE_AMBIENCES.map((t) => t.id));
  });
  it("applies a recovered choice strongly, remembers it, and clears overrides for old modes", () => {
    const theme = SITE_AMBIENCES[0];
    if (!theme) throw new Error("Missing palettes");
    applyLegacyAmbience(theme);
    expect(document.documentElement.style.getPropertyValue("--theme-card")).toBe(theme.cardHex);
    expect(document.documentElement.style.getPropertyValue("--menu-theme-accent-2")).toBe(theme.accentHex);
    expect(localStorage.getItem("lovanet.theme")).toBe(theme.id);
    clearAmbienceTokens();
    expect(document.documentElement.style.getPropertyValue("--theme-card")).toBe("");
    expect(document.documentElement.dataset.colourAmbience).toBeUndefined();
  });
});