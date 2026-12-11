import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { cleanSearchMetadata, HOME_TITLE, metaFor, ROUTES, SUPPORTED_LOCALES } from "@/lib/seoI18n";
import { rewriteHead } from "../../scripts/vite-plugin-prerender-locales";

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

  it("removes only the requested separators from emitted search metadata", () => {
    expect(cleanSearchMetadata("Titre | gtgwhte.com — Central 20158")).toBe("Titre gtgwhte.com Central 20158");
    const source = readFileSync("index.html", "utf8");
    for (const locale of SUPPORTED_LOCALES) {
      const metadata = metaFor(locale, "/connexion");
      const html = rewriteHead(source, locale, "/connexion", metadata);
      const title = html.match(/<title>(.*?)<\/title>/)?.[1] ?? "";
      const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
      expect(title).toBe(cleanSearchMetadata(metadata.title));
      expect(description).toBe(cleanSearchMetadata(metadata.description));
      expect(title).not.toMatch(/[|—]/);
      expect(description).not.toMatch(/[|—]/);
      expect(html).toContain(`<meta property="og:title" content="${title}" />`);
      expect(html).toContain(`<meta name="twitter:title" content="${title}" />`);
      const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? "{}");
      const webPage = graph["@graph"].find((node: { "@type": string }) => node["@type"] === "WebPage");
      expect(webPage.name).toBe(title);
      expect(webPage.description).toBe(description);
      expect(webPage.name).not.toMatch(/[|—]/);
      expect(webPage.description).not.toMatch(/[|—]/);
    }
  });
});
