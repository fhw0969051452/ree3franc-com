import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { getSiteOrigin } from "@/lib/siteOrigin";
import { metaFor, normalizeRoute, SUPPORTED_LOCALES } from "@/lib/seoI18n";
import { rewriteHead } from "../../scripts/vite-plugin-prerender-locales";
import { LOCALES, KEY_PATHS, SITE } from "../../scripts/ping-search-engines.mjs";

describe("Unified public indexing", () => {
  it("makes /connexion/ discoverable while preserving Lovanet aliases and existing rich data", () => {
    expect(normalizeRoute("/connexion/")).toBe("/connexion");
    expect(normalizeRoute("/en/connexion/")).toBe("/connexion");
    expect(KEY_PATHS).toContain("/connexion");
    const source = readFileSync("index.html", "utf8");
    const html = rewriteHead(source, "fr", "/connexion", metaFor("fr", "/connexion"));
    expect(html).toContain('href="https://ree-3.com/connexion"');
    expect(html).toContain('"Lovanet", "lovanet.fr"');
    expect(html).toContain('"@type": "SearchAction"');
    expect(html).toContain('"@type": "Organization"');
    const sitemap = readFileSync("public/sitemap-i18n.xml", "utf8");
    expect(sitemap).toContain("<loc>https://ree-3.com/connexion</loc>");
    expect(sitemap).toContain("<loc>https://ree-3.com/en/connexion</loc>");
  });
  it("keeps ree-3.com canonical even on a legacy host", () => {
    expect(getSiteOrigin()).toBe("https://ree-3.com");
    expect(SITE).toBe("https://ree-3.com");
  });
  it("notifies all 18 languages and the current services", () => {
    expect(["fr", ...LOCALES].sort()).toEqual([...SUPPORTED_LOCALES].sort());
    expect(KEY_PATHS).toContain("/partenaires");
    expect(KEY_PATHS).toContain("/thematiques");
    expect(KEY_PATHS).toContain("/vi/partenaires");
  });
  it("emits one current social title and self-referencing URL per section", () => {
    const source = readFileSync("index.html", "utf8");
    const duplicate = source.replace("</head>", '<meta data-rh="true" property="og:title" content="Old Lovanet"></head>');
    const html = rewriteHead(duplicate, "fr", "/magasin", metaFor("fr", "/magasin"));
    expect(html.match(/property="og:title"/g)).toHaveLength(1);
    expect(html).not.toContain("Old Lovanet");
    expect(html).toContain('rel="canonical" href="https://ree-3.com/magasin"');
  });
});