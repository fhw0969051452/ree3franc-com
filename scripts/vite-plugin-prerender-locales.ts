import { EXTRA_OG_LOCALE, RTL_LOCALES } from "../src/lib/seoI18nExtra";
import searchImage from "../src/assets/search/central-search-default.png.asset.json";
// Vite plugin: after `vite build` writes dist/index.html, we clone it into
// dist/{lang}/{route}/index.html for every non-default locale × indexable
// route, swapping <title>, <meta description>, <html lang>, canonical,
// og:*, twitter:* and hreflang alternates so bots read the localized head
// WITHOUT depending on client-side JS execution.
//
// Lovable hosting serves the bare file when the URL matches an existing
// file in dist/, so /en/magasin/index.html is delivered as-is; only URLs with
// no matching file fall back to the SPA index.html. This gives Google a
// distinct, static, fully-translated document per language + route.

import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import type { Plugin } from "vite";
import { organizationNode, shopNodes } from "../src/lib/seoGraph";
import { MARKETPLACES } from "../src/data/marketplaces";
import { cleanSearchMetadata, metaFor, SITE_BRAND, SUPPORTED_LOCALES, DEFAULT_LOCALE, ROUTES, type Locale, type RouteKey } from "../src/lib/seoI18n";
import { SITE_ALIASES } from "../src/lib/siteAliases";

const OG_LOCALE: Record<Locale, string> = {
  fr: "fr_FR", en: "en_US", es: "es_ES", de: "de_DE",
  it: "it_IT", pt: "pt_BR", ja: "ja_JP", zh: "zh_CN",
  ...EXTRA_OG_LOCALE,
};

type Meta = { title: string; description: string };

const SITE = "https://gtgwhte.com";
const NAVIGATION_ROUTES: RouteKey[] = [
  "/", "/monde", "/magasin", "/cinema", "/actus", "/podium",
  "/thematiques", "/partenaires", "/connexion", "/nous-ecrire", "/legals", "/trailers",
];

function localizedPath(route: string, locale: Locale) {
  const suffix = route === "/" ? "" : route;
  return locale === DEFAULT_LOCALE ? (suffix || "/") : `/${locale}${suffix}`;
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function navigationElements(locale: Locale) {
  return NAVIGATION_ROUTES.map((route, index) => {
    const meta = metaFor(locale, route);
    return {
      "@type": "SiteNavigationElement",
      position: index + 1,
      name: cleanSearchMetadata(meta.title),
      description: cleanSearchMetadata(meta.description),
      url: `${SITE}${localizedPath(route, locale)}`,
    };
  });
}

function renderHead(locale: Locale, route: string, meta: Meta): string {
  const title = cleanSearchMetadata(meta.title);
  const description = cleanSearchMetadata(meta.description);
  const canonical = `${SITE}${localizedPath(route, locale)}`;
  const hreflangs = SUPPORTED_LOCALES.map(
    (l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${localizedPath(route, l)}" />`,
  ).join("\n    ");
  const xDefault = `<link rel="alternate" hreflang="x-default" href="${SITE}${route === "/" ? "/" : route}" />`;
  const ogAlt = SUPPORTED_LOCALES
    .filter((l) => l !== locale)
    .map((l) => `<meta property="og:locale:alternate" content="${OG_LOCALE[l]}" />`)
    .join("\n    ");

  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${canonical}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta property="og:locale" content="${OG_LOCALE[locale]}" />`,
    ogAlt,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    hreflangs,
    xDefault,
    `<script type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: title,
      description,
      url: canonical,
      inLanguage: locale,
      isPartOf: { "@type": "WebSite", "@id": "https://gtgwhte.com/#website" },
    })}</script>`,
  ].join("\n    ");
}


/** Full static JSON-LD graph: organisation, site, page, breadcrumb and, on /magasin, the stores. */
function staticGraph(locale: Locale, route: string, meta: Meta, canonical: string, imageUrl: string) {
  const home = `${SITE}${localizedPath("/", locale)}`;
  const crumbs = [{ name: metaFor(locale, "/").title.split(/\s[|—-]\s/)[0], url: home }];
  if (route !== "/") crumbs.push({ name: meta.title.split(/\s[|—-]\s/)[0], url: canonical });
  return {
    "@context": "https://schema.org",
    "@graph": [
      organizationNode(imageUrl),
      { "@type": "WebSite", "@id": `${SITE}/#website`, url: SITE, name: SITE_BRAND, alternateName: [...SITE_ALIASES], inLanguage: locale, publisher: { "@id": `${SITE}/#organization` },
        potentialAction: { "@type": "SearchAction", target: `${SITE}/selection?q={search_term_string}`, "query-input": "required name=search_term_string" } },
      ...navigationElements(locale),
      { "@type": "WebPage", "@id": `${canonical}#webpage`, name: meta.title, headline: meta.title, description: meta.description, url: canonical, inLanguage: locale,
        isPartOf: { "@id": `${SITE}/#website` }, primaryImageOfPage: { "@type": "ImageObject", url: imageUrl }, image: imageUrl, breadcrumb: { "@id": `${canonical}#breadcrumb` } },
      { "@type": "BreadcrumbList", "@id": `${canonical}#breadcrumb`, itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })) },
      ...(route === "/magasin" ? shopNodes(canonical) : []),
    ],
  };
}

/** Crawlable HTML for bots that do not run JS: page heading, description and links to every section. */
function noscriptBlock(locale: Locale, route: string, meta: Meta): string {
  const links = ROUTES.map((r) => `<li><a href="${SITE}${localizedPath(r, locale)}">${esc(metaFor(locale, r).title)}</a></li>`).join("");
  const shop = route === "/magasin"
    ? `<h2>${esc(meta.title)}</h2><ul>${MARKETPLACES.map((m) => `<li><a href="${SITE}${localizedPath("/magasin", locale)}#${m.id}">${esc(m.label)}</a> — ${esc(m.tagline)}</li>`).join("")}</ul>`
    : "";
  const news = route === "/actus" ? '<p><a href="/actus-plan.html">Actus — articles et sources</a></p>' : "";
  return `<noscript><main><h1>${esc(meta.title)}</h1><p>${esc(meta.description)}</p>${shop}${news}<nav aria-label="Central 20158"><ul>${links}</ul></nav></main></noscript>`;
}

export function rewriteHead(html: string, locale: Locale, route: string, meta: Meta): string {
  let out = html;
  const seoMeta = {
    title: cleanSearchMetadata(meta.title),
    description: cleanSearchMetadata(meta.description),
  };
  const imageUrl = `${SITE}${searchImage.url}`;
  out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");
  out = out.replace(/<meta\b[^>]*\bname="keywords"[^>]*>/g, "");
  out = out.replace(/(<meta\b[^>]*(?:property="og:image(?::secure_?url)?"|name="twitter:image")[^>]*content=")[^"]*(")/g, `$1${imageUrl}$2`);
  out = out.replace(/(<meta\b[^>]*property="og:image:type"[^>]*content=")[^"]*(")/g, '$1image/png$2');
  out = out.replace(/(<meta\b[^>]*property="og:image:width"[^>]*content=")[^"]*(")/g, '$11792$2');
  out = out.replace(/(<meta\b[^>]*property="og:image:height"[^>]*content=")[^"]*(")/g, '$1768$2');
  // Replace the static <title>
  out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(seoMeta.title)}</title>`);
  // Replace the sitewide description
  out = out.replace(
    /<meta\b[^>]*\bname="description"[^>]*>/,
    `<meta name="description" content="${esc(seoMeta.description)}" />`,
  );
  // Swap html lang
  out = out.replace(/<html lang="[^"]*">/, `<html lang="${locale}"${RTL_LOCALES.has(locale) ? ' dir="rtl"' : ""}>`);
  // Replace canonical
  const canonical = `${SITE}${localizedPath(route, locale)}`;
  out = out.replace(
    /<link\b[^>]*\brel="canonical"[^>]*>/,
    `<link rel="canonical" href="${canonical}" />`,
  );
  if (!/<link\b[^>]*\brel="canonical"/.test(out)) out = out.replace("</head>", `<link rel="canonical" href="${canonical}" /></head>`);
  // Drop the existing hreflang alternates block — we'll inject a fresh one.
  out = out.replace(/(\s*<link rel="alternate" hreflang="[^"]+"[^>]*>)+/g, "");
  // Replace og:title / og:description / og:url / twitter:title / twitter:description
  const replacements: Array<[RegExp, string]> = [
    [/<meta\b[^>]*\bproperty="og:title"[^>]*>/g, `<meta property="og:title" content="${esc(seoMeta.title)}" />`],
    [/<meta\b[^>]*\bproperty="og:description"[^>]*>/g, `<meta property="og:description" content="${esc(seoMeta.description)}" />`],
    [/<meta\b[^>]*\bproperty="og:url"[^>]*>/g, `<meta property="og:url" content="${canonical}" />`],
    [/<meta\b[^>]*\bproperty="og:site_name"[^>]*>/g, `<meta property="og:site_name" content="${SITE_BRAND}" />`],
    [/<meta\b[^>]*\bname="twitter:title"[^>]*>/g, `<meta name="twitter:title" content="${esc(seoMeta.title)}" />`],
    [/<meta\b[^>]*\bname="twitter:description"[^>]*>/g, `<meta name="twitter:description" content="${esc(seoMeta.description)}" />`],
  ];
  for (const [re, val] of replacements) {
    if (re.test(out)) {
      re.lastIndex = 0;
      let inserted = false;
      out = out.replace(re, () => { if (inserted) return ""; inserted = true; return val; });
    }
    else out = out.replace("</head>", `    ${val}\n  </head>`);
  }
  // Inject fresh hreflang alternates + WebPage JSON-LD + og:locale
  const injected = [
    ...SUPPORTED_LOCALES.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${localizedPath(route, l)}" />`),
    `<link rel="alternate" hreflang="x-default" href="${SITE}${route === "/" ? "/" : route}" />`,
    `<meta property="og:locale" content="${OG_LOCALE[locale]}" />`,
    ...SUPPORTED_LOCALES.filter((l) => l !== locale).map(
      (l) => `<meta property="og:locale:alternate" content="${OG_LOCALE[l]}" />`,
    ),
    `<script type="application/ld+json">${JSON.stringify(staticGraph(locale, route, seoMeta, canonical, imageUrl))}</script>`,
  ].join("\n    ");
  out = out.replace("</head>", `    ${injected}\n  </head>`);
  const localizedNoScript = noscriptBlock(locale, route, meta);
  const noScriptPattern = /<noscript\b[^>]*>[\s\S]*?<\/noscript>/i;
  out = noScriptPattern.test(out)
    ? out.replace(noScriptPattern, localizedNoScript)
    : out.replace("</body>", `${localizedNoScript}</body>`);
  return out;
}

export default function prerenderLocalesPlugin(): Plugin {
  return {
    name: "prerender-locales",
    apply: "build",
    closeBundle() {
      const distDir = resolve("dist");
      const indexPath = join(distDir, "index.html");
      if (!existsSync(indexPath)) {
        console.warn("[prerender-locales] dist/index.html not found — skipping");
        return;
      }
      const sourceHtml = readFileSync(indexPath, "utf8");
      const html = rewriteHead(sourceHtml, DEFAULT_LOCALE, "/", metaFor(DEFAULT_LOCALE, "/"));
      writeFileSync(indexPath, html, "utf8");
      let count = 0;
      // For every locale × every indexable route, emit a static route document
      // so crawlers receive the correct title and description without JS.
      for (const locale of SUPPORTED_LOCALES) {
        for (const route of ROUTES) {
          if (locale === DEFAULT_LOCALE && route === "/") continue;
          const meta = metaFor(locale, route);
          const rel = locale === DEFAULT_LOCALE
            ? route
            : route === "/" ? `/${locale}` : `/${locale}${route}`;
          const outDir = join(distDir, rel);
          mkdirSync(outDir, { recursive: true });
          writeFileSync(join(outDir, "index.html"), rewriteHead(html, locale, route, meta), "utf8");
          count++;
        }
      }
      console.log(`[prerender-locales] wrote ${count} localized HTML files`);
    },
  };
}