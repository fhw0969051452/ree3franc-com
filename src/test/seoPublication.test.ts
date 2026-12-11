import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { getSiteOrigin } from "@/lib/siteOrigin";
import { metaFor, normalizeRoute, SUPPORTED_LOCALES } from "@/lib/seoI18n";
import { rewriteHead } from "../../scripts/vite-plugin-prerender-locales";
import { LOCALES, KEY_PATHS, SITE } from "../../scripts/ping-search-engines.mjs";

describe("Unified public indexing", () => {
  it("uses gtgwhte.com as the primary identity and keeps only brand aliases", () => {
    const source = readFileSync("index.html", "utf8");
    for (const locale of SUPPORTED_LOCALES) {
      const html = rewriteHead(source, locale, "/cinema", metaFor(locale, "/cinema"));
      const graphs = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .map((match) => JSON.parse(match[1]));
      const nodes = graphs.flatMap((graph) => graph["@graph"] ?? [graph]);
      const organization = nodes.find((node) => node["@type"] === "Organization");
      const website = nodes.find((node) => node["@type"] === "WebSite");
      expect(organization.name).toBe("gtgwhte.com");
      expect(organization.alternateName).toContain("Central 20158");
      expect(organization.alternateName).not.toContain("webgtgwhte.com");
      expect(organization.alternateName).not.toContain("ree-3.com");
      expect(organization.alternateName).not.toContain("lovanet.fr");
      expect(website.name).toBe("gtgwhte.com");
      expect(website.alternateName).toContain("Central 20158");
      expect(html).not.toMatch(/<meta\b[^>]*name="keywords"/i);
    }
  });
  it("keeps sitemap page locations and robots directives on the canonical gtgwhte.com domain", () => {
    for (const file of readdirSync("public").filter((name) => name.includes("sitemap") && name.endsWith(".xml"))) {
      const xml = readFileSync(`public/${file}`, "utf8");
      for (const match of xml.matchAll(/<(?:loc|video:player_loc|video:content_loc)\b[^>]*>([^<]+)<\//g)) {
        if (match[0].startsWith("<loc>")) expect(new URL(match[1]).hostname).toBe("gtgwhte.com");
      }
    }
    if (!existsSync("public/sitemap-videos.xml")) return;
    const videoSitemap = readFileSync("public/sitemap-videos.xml", "utf8");
    expect(videoSitemap).not.toContain("trailer-card-logo.jpg");
    expect(videoSitemap).toContain("<video:thumbnail_loc>");
    const directives = readFileSync("public/robots.txt", "utf8").match(/^Sitemap: .+$/gm) ?? [];
    expect(directives.length).toBeGreaterThan(0);
    for (const directive of directives) expect(new URL(directive.slice(9)).hostname).toBe("gtgwhte.com");
  });
  it("makes /connexion/ discoverable without reintroducing redirected domains", () => {
    expect(normalizeRoute("/connexion/")).toBe("/connexion");
    expect(normalizeRoute("/en/connexion/")).toBe("/connexion");
    expect(normalizeRoute("/reset-password")).toBe("/reset-password");
    expect(KEY_PATHS).not.toContain("/reset-password");
    expect(KEY_PATHS).toContain("/connexion");
    const source = readFileSync("index.html", "utf8");
    const html = rewriteHead(source, "fr", "/connexion", metaFor("fr", "/connexion"));
    expect(html).toContain('href="https://gtgwhte.com/connexion"');
    expect(html).toContain('"Lovanet"');
    expect(html).not.toContain("lovanet.fr");
    expect(html).not.toContain("ree-3.com");
    const graphs = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map((match) => JSON.parse(match[1]));
    const nodes = graphs.flatMap((graph) => graph["@graph"] ?? [graph]);
    expect(nodes.some((node) => node.potentialAction?.["@type"] === "SearchAction")).toBe(true);
    expect(nodes.some((node) => node["@type"] === "Organization")).toBe(true);
    const sitemap = readFileSync("public/sitemap-i18n.xml", "utf8");
    expect(sitemap).toContain("<loc>https://gtgwhte.com/connexion</loc>");
    expect(sitemap).toContain("<loc>https://gtgwhte.com/en/connexion</loc>");
  });
  it("presents the English account page with a clear title and self-referencing localized metadata", () => {
    const source = readFileSync("index.html", "utf8");
    const html = rewriteHead(source, "en", "/connexion", metaFor("en", "/connexion"));
    expect(metaFor("en", "/connexion").title).toContain("Sign in or create an account");
    expect(metaFor("en", "/connexion").description).toContain("create a Central 20158 account");
    expect(html).toContain('<link rel="canonical" href="https://gtgwhte.com/en/connexion" />');
    expect(html).toContain('hreflang="en" href="https://gtgwhte.com/en/connexion"');
    expect(html).toContain('hreflang="x-default" href="https://gtgwhte.com/connexion"');
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).not.toContain("Central 20158 : anime, manga, cinéma");
  });
  it("keeps ree-3.com canonical even on a legacy host", () => {
    expect(getSiteOrigin()).toBe("https://gtgwhte.com");
    expect(SITE).toBe("https://gtgwhte.com");
  });
  it("notifies all 18 languages and the current services", () => {
    expect(["fr", ...LOCALES].sort()).toEqual([...SUPPORTED_LOCALES].sort());
    expect(KEY_PATHS).toContain("/partenaires");
    expect(KEY_PATHS).toContain("/thematiques");
    expect(KEY_PATHS).toContain("/vi/partenaires");
  });
  it("renders localized sitelink navigation for all 18 languages", () => {
    const source = readFileSync("index.html", "utf8");
    const navigationRoutes = [
      "/", "/monde", "/magasin", "/cinema", "/actus", "/podium",
      "/thematiques", "/partenaires", "/connexion", "/nous-ecrire", "/legals",
    ];
    for (const locale of SUPPORTED_LOCALES) {
      const html = rewriteHead(source, locale, "/connexion", metaFor(locale, "/connexion"));
      const graphs = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .map((match) => JSON.parse(match[1]));
      const navigation = graphs.flatMap((graph) => graph["@graph"] ?? [])
        .filter((node) => node["@type"] === "SiteNavigationElement");
      expect(navigation).toHaveLength(11);
      expect(navigation.map((node) => node.url)).toEqual(navigationRoutes.map((route) => {
        const localizedRoute = locale === "fr" ? route : route === "/" ? `/${locale}` : `/${locale}${route}`;
        return `https://gtgwhte.com${localizedRoute}`;
      }));
      expect(navigation.find((node) => node.url.endsWith("/connexion"))?.name).toBe(metaFor(locale, "/connexion").title);
    }
  });
  it("emits one current social title and self-referencing URL per section", () => {
    const source = readFileSync("index.html", "utf8");
    const duplicate = source.replace("</head>", '<meta data-rh="true" property="og:title" content="Old Lovanet"></head>');
    const html = rewriteHead(duplicate, "fr", "/magasin", metaFor("fr", "/magasin"));
    expect(html.match(/property="og:title"/g)).toHaveLength(1);
    expect(html).not.toContain("Old Lovanet");
    expect(html).toContain('rel="canonical" href="https://gtgwhte.com/magasin"');
  });
  it("keeps crawl feeds deduplicated and removes merchant favicons", () => {
    for (const file of ["news-sitemap.xml", "google-news-sitemap.xml"]) {
      const xml = readFileSync(`public/${file}`, "utf8");
      const locations = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
      expect(new Set(locations).size).toBe(locations.length);
    }

    const rss = readFileSync("public/rss.xml", "utf8");
    const rssIds = [...rss.matchAll(/<guid[^>]*>(.*?)<\/guid>/g)].map((match) => match[1]);
    expect(new Set(rssIds).size).toBe(rssIds.length);

    const atom = readFileSync("public/atom.xml", "utf8");
    const atomIds = [...atom.matchAll(/<entry>[\s\S]*?<id>(.*?)<\/id>[\s\S]*?<\/entry>/g)].map((match) => match[1]);
    expect(new Set(atomIds).size).toBe(atomIds.length);
    expect(readFileSync("public/sitemap.xml", "utf8")).not.toContain("google.com/s2/favicons");
    // The owner explicitly added Naver's Yeti alongside the wildcard crawler.
    const robots = readFileSync("public/robots.txt", "utf8");
    expect(robots.match(/^User-agent:\s*\*\s*$/gm)).toHaveLength(1);
    expect(robots.match(/^User-agent:\s*Yeti\s*$/gm)).toHaveLength(1);
  });
});