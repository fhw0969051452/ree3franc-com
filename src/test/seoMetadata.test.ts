import { describe, expect, it } from "vitest";
import { HOME_TITLE, metaFor, ROUTES, SUPPORTED_LOCALES } from "@/lib/seoI18n";

describe("Branded route metadata", () => {
  it("uses the owner's exact home title on every locale", () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(metaFor(locale, "/").title).toBe(HOME_TITLE);
    }
  });

  it("provides descriptive titles and descriptions for every localized route", () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const route of ROUTES) {
        const meta = metaFor(locale, route);
        if (route === "/") {
          expect(meta.title).toBe(HOME_TITLE);
        } else {
          // Secondary pages keep the brand and the primary domain in their title.
          expect(meta.title).toContain("Central 20158");
          expect(meta.title).toContain("gtgwhte");
        }
        expect(meta.description.length).toBeGreaterThanOrEqual(30);
        expect(meta.title).not.toContain("ree-3");
        expect(meta.description).not.toContain("ree-3.com");
      }
    }
  });
});
