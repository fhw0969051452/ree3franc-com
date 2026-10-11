import { describe, expect, it } from "vitest";
import { metaFor, ROUTES, SUPPORTED_LOCALES } from "@/lib/seoI18n";

describe("Branded route metadata", () => {
  it("provides descriptive titles and descriptions for every localized route", () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const route of ROUTES) {
        const meta = metaFor(locale, route);
        expect(meta.title).toContain("Central20158");
        expect(meta.title).toContain("ree-3");
        expect(meta.description).toContain("ree-3.com");
        expect(meta.description.length).toBeGreaterThanOrEqual(30);
      }
    }
  });
});