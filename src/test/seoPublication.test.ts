import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { getSiteOrigin } from "@/lib/siteOrigin";
import { metaFor, normalizeRoute, SUPPORTED_LOCALES } from "@/lib/seoI18n";
import { rewriteHead } from "../../scripts/vite-plugin-prerender-locales";
import { LOCALES, KEY_PATHS, SITE } from "../../scripts/ping-search-engines.mjs";

describe("Unified public indexing", () => {
  it("preserves animeofficiel.com as an alias in all localized static pages", () => {
    const source = readFileSync("index.html", "utf8");
    for (const locale of SUPPORTED_LOCALES) {
      const html = rewriteHead(source, locale, "/cinema", metaFor(locale, "/cinema"));
      const graphs = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .map((match) => JSON.parse(match[1]));
      expect(graphs.find((graph) => graph["@type"] === "Organization").alternateName).toContain("animeofficiel.com");
      expect(graphs.find((graph) => graph["@type"] === "WebSite").alternateName).toContain("animeofficiel.com");
    }
  });
  it("keeps sitemap page locations and robots directives on the canonical ree-3.com domain", () => {
    for (const file of readdirSync("public").filter((name) => name.includes("sitemap") && name.endsWith(".xml"))) {
      const xml = readFileSync(`public/${file}`, "utf8");
      for (const match of xml.matchAll(/<(?:loc|video:player_loc|video:content_loc)\b[^>]*>([^<]+)<\//g)) {
        if (match[0].startsWith("<loc>")) expect(new URL(match[1]).hostname).toBe("ree-3.com");
      }
    }
    const videoSitemap = readFileSync("public/sitemap-videos.xml", "utf8");
    expect(videoSitemap).not.toContain("trailer-card-logo.jpg");
    expect(videoSitemap).toContain("<video:thumbnail_loc>");
    const directives = readFileSync("public/robots.txt", "utf8").match(/^Sitemap: .+$/gm) ?? [];
    expect(directives.length).toBeGreaterThan(0);
    for (const directive of directives) expect(new URL(directive.slice(9)).hostname).toBe("ree-3.com");
  });
  it("makes /connexion/ discoverable while preserving Lovanet aliases and existing rich data", () => {
    expect(normalizeRoute("/connexion/")).toBe("/connexion");
    expect(normalizeRoute("/en/connexion/")).toBe("/connexion");
    expect(normalizeRoute("/reset-password")).toBe("/reset-password");
    expect(KEY_PATHS).not.toContain("/reset-password");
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