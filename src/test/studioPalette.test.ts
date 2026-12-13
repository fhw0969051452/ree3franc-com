import { describe, expect, it } from "vitest";
import { readStudioPalette } from "@/components/bots/studioPalette";

describe("studio palette", () => {
  it("uses a visible palette before the page-scoped CSS tokens are mounted", () => {
    const palette = readStudioPalette(".missing-studio-page");

    expect(palette.white).toBe("#ffffff");
    expect(palette.cyan).toBe("#20bfcf");
    expect(Object.values(palette).every(Boolean)).toBe(true);
  });
});
