import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { cleanSearchMetadata, HOME_TITLE, HOME_TITLE_EN, metaFor, normalizeRoute, ROUTES, SUPPORTED_LOCALES } from "@/lib/seoI18n";
import { rewriteHead } from "../../scripts/vite-plugin-prerender-locales";

describe("Branded route metadata", () => {
  it("uses a concise home title on every locale", () => {
    for (const locale of SUPPORTED_LOCALES) {
      const title = metaFor(locale, "/").title;
      expect(title).toBe(locale === "en" ? HOME_TITLE_EN : HOME_TITLE);
      expect(title).toMatch(/^GTGWHTE/);
      expect(title.length).toBeLessThanOrEqual(70);
    }
  });

  it("provides descriptive titles and descriptions for every localized route", () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const route of ROUTES) {
        const meta = metaFor(locale, route);
        if (route === "/") {
          expect(meta.title).toMatch(/^GTGWHTE/);
        } else {
          expect(meta.title).toContain("GTGWHTE");
        }
        expect(meta.description.length, `${locale} ${route}: ${meta.description}`).toBeGreaterThanOrEqual(10);
        expect(meta.title).not.toMatch(/Central\s*c?\s*20158|ree[\s-]*3(?:franc)?/i);
        expect(meta.description).not.toMatch(/Central\s*c?\s*20158|ree[\s-]*3(?:franc)?/i);
        expect(meta.title).not.toContain("ree-3");
        expect(meta.description).not.toContain("ree-3.com");
      }
    }
  });

  it("uses only the current brand in localized organization and website identities", () => {
    const source = readFileSync("index.html", "utf8");
    for (const locale of SUPPORTED_LOCALES) {
      const html = rewriteHead(source, locale, "/cinema", metaFor(locale, "/cinema"));
      const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? "{}");
      for (const type of ["Organization", "WebSite"]) {
        const node = graph["@graph"].find((item: { "@type": string }) => item["@type"] === type);
        expect(node.name).toBe("GTGWHTE");
        expect(node.alternateName).toEqual(["gtgwhte.com"]);
      }
    }
  });

  it("normalizes separators and the former brand in emitted search metadata", () => {
    expect(cleanSearchMetadata("Titre | gtgwhte.com — Central 20158")).toBe("Titre gtgwhte.com GTGWHTE");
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

  it("lets client-side Helmet replace static descriptions and canonicals", () => {
    const source = readFileSync("index.html", "utf8");
    const html = rewriteHead(source, "fr", "/", metaFor("fr", "/"));
    const descriptions = [...html.matchAll(/<meta\b[^>]*name="description"[^>]*>/g)].map((match) => match[0]);
    const canonicals = [...html.matchAll(/<link\b[^>]*rel="canonical"[^>]*>/g)].map((match) => match[0]);
    expect(descriptions).toHaveLength(1);
    expect(descriptions[0]).toContain('data-rh="true"');
    expect(canonicals).toHaveLength(1);
    expect(canonicals[0]).toContain('data-rh="true"');
  });

  it("emits the exact brand, verified logo, search URL and localized canonical", () => {
    const source = readFileSync("index.html", "utf8");
    const landing = readFileSync("src/pages/RootLandingPage.jsx", "utf8");
    expect(landing).toContain("{SITE_BRAND} · {copy.homeTitle}");

    for (const locale of ["fr", "en"] as const) {
      const html = rewriteHead(source, locale, "/", metaFor(locale, "/"));
      const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? "{}");
      const organization = graph["@graph"].find((node: { "@type": string }) => node["@type"] === "Organization");
      const website = graph["@graph"].find((node: { "@type": string }) => node["@type"] === "WebSite");

      expect(canonical).toBe(locale === "fr" ? "https://gtgwhte.com/" : "https://gtgwhte.com/en");
      expect(organization.name).toBe("GTGWHTE");
      expect(organization.alternateName).toContain("gtgwhte.com");
      expect(organization.logo.url).toBe("https://gtgwhte.com/central-app-512-v45.png");
      expect(organization.sameAs).toEqual(["https://www.youtube.com/channel/UC0T9pcWA9_lpdB6-ZucZYmw"]);
      expect(website.name).toBe("GTGWHTE");
      expect(website.potentialAction.target).toBe("https://gtgwhte.com/repertoire?q={search_term_string}");
    }
  });

  it("publishes a factual about page and removes unsupported store claims", () => {
    const about = readFileSync("public/a-propos.html", "utf8");
    expect(about).toContain("<title>À propos de GTGWHTE");
    expect(about).toContain('rel="canonical" href="https://gtgwhte.com/a-propos.html"');
    expect(about).toContain("La présence d’une marque dans le répertoire ne signifie pas");
    const aboutJsonLd = JSON.parse(about.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? "{}");
    expect(aboutJsonLd["@context"]).toBe("https://schema.org");
    expect(aboutJsonLd["@graph"].map((node: { "@type": string }) => node["@type"])).toEqual(["WebSite", "AboutPage"]);
    expect(aboutJsonLd["@graph"][0].name).toBe("GTGWHTE");
    expect(aboutJsonLd["@graph"][0].alternateName).toContain("gtgwhte.com");
    expect(readFileSync("public/sitemap.xml", "utf8")).toContain("<loc>https://gtgwhte.com/a-propos.html</loc>");
    expect(readFileSync("public/sitemap-pages.xml", "utf8")).toContain("<loc>https://gtgwhte.com/a-propos.html</loc>");

    const source = readFileSync("index.html", "utf8");
    const html = rewriteHead(source, "fr", "/magasin", metaFor("fr", "/magasin"));
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? "{}");
    const organization = graph["@graph"].find((node: { "@type": string }) => node["@type"] === "Organization");
    const store = graph["@graph"].find((node: { "@type": string }) => node["@type"] === "OnlineStore");
    expect(organization).not.toHaveProperty("paymentAccepted");
    expect(organization).not.toHaveProperty("currenciesAccepted");
    expect(organization).not.toHaveProperty("contactPoint");
    expect(store).not.toHaveProperty("paymentAccepted");
    expect(store).not.toHaveProperty("currenciesAccepted");
    expect(store).not.toHaveProperty("areaServed");
    expect(JSON.stringify(graph)).not.toContain("Marketplaces partenaires");
    expect(JSON.stringify(graph)).not.toContain('"description":"Des millions de produits');
  });

  it("makes the application presentation discoverable without claiming a download is ready", () => {
    const application = readFileSync("public/application.html", "utf8");
    expect(application).toContain('rel="canonical" href="https://gtgwhte.com/application.html"');
    expect(application).toContain("La vidéo et le téléchargement seront ajoutés");
    expect(readFileSync("public/sitemap.xml", "utf8")).toContain("<loc>https://gtgwhte.com/application.html</loc>");
    expect(readFileSync("scripts/generate-sitemap-i18n.ts", "utf8")).toContain("/application.html");
  });

  it("uses factual branded snippets for the cinema, moments and shop pages", () => {
    const expectedTitles = {
      fr: {
        "/cinema": "Cinéma : films, séries et animés | GTGWHTE",
        "/moments": "Anime Moments : extraits et scènes cultes | GTGWHTE",
        "/magasin": "Boutique GTGWHTE – Produits GTGWHTE",
      },
      en: {
        "/cinema": "Movies, series and anime catalog | GTGWHTE",
        "/moments": "Anime Moments: clips and memorable scenes | GTGWHTE",
        "/magasin": "GTGWHTE Shop – GTGWHTE Products",
      },
    } as const;

    for (const locale of ["fr", "en"] as const) {
      for (const route of ["/cinema", "/moments", "/magasin"] as const) {
        const meta = metaFor(locale, route);
        expect(meta.title).toBe(expectedTitles[locale][route]);
        expect(meta.title.length, `${locale} ${route}: ${meta.title}`).toBeLessThanOrEqual(60);
        expect(meta.description.length).toBeLessThanOrEqual(160);
        expect(meta.description).toContain("GTGWHTE");
        expect(meta.description).not.toMatch(/exclusif|official shop|boutique officielle/i);
      }
    }
  });

  it("uses dedicated branded metadata for the directory, channels and editorial rubrics", () => {
    for (const locale of ["fr", "en"] as const) {
      for (const route of ["/repertoire", "/chaines", "/actus", "/prochainement", "/selection", "/trailers"] as const) {
        const meta = metaFor(locale, route);
        expect(meta.title).toContain("GTGWHTE");
        expect(meta.title.length, `${locale} ${route}: ${meta.title}`).toBeLessThanOrEqual(60);
        expect(meta.description).toContain("GTGWHTE");
        expect(meta.description.length).toBeLessThanOrEqual(160);
      }
    }
  });

  it("maps dynamic content routes to their section metadata instead of the homepage", () => {
    expect(normalizeRoute("/en/lecture/films/example")).toBe("/trailers");
    expect(normalizeRoute("/trailer/series/example.html")).toBe("/trailers");
    expect(normalizeRoute("/prochainement/123")).toBe("/prochainement");
    expect(normalizeRoute("/magasin/own")).toBe("/magasin");
    expect(normalizeRoute("/monde/hubs")).toBe("/monde");
    expect(normalizeRoute("/hub/ferry")).toBe("/hub-gare");
  });
});
