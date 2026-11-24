import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import {
  SUPPORTED_LOCALES,
  HREFLANG_MAP,
  DEFAULT_LOCALE,
  detectLocale,
  localeFromPathname,
  normalizeRoute,
  metaFor,
} from "@/lib/seoI18n";
import { EXTRA_OG_LOCALE } from "@/lib/seoI18nExtra";
import { getSiteOrigin } from "@/lib/siteOrigin";
import { useLocale } from "@/contexts/LocaleContext";
import { DEFAULT_SEARCH_IMAGE, SEARCH_IMAGE_WIDTH, SEARCH_IMAGE_HEIGHT } from "@/lib/searchMedia";
import { SITE_ALIASES } from "@/lib/siteAliases";
import { organizationNode, shopNodes } from "@/lib/seoGraph";

const PRIMARY_SITE = getSiteOrigin();
const ALTERNATE_SITES: string[] = [];
const SOCIAL_PROFILES = ["https://www.youtube.com/channel/UC0T9pcWA9_lpdB6-ZucZYmw"];
const HOME_SOCIAL_IMAGE = DEFAULT_SEARCH_IMAGE;
const DEFAULT_SOCIAL_IMAGE = DEFAULT_SEARCH_IMAGE;
const LOGO = `${PRIMARY_SITE}/favicon.png`;
const GOOGLE_SITE_VERIFICATION = (import.meta.env.VITE_GOOGLE_SITE_VERIFICATION || "nRA_Yjav-lJh3q9ecwEhKlnszV76VzD1mlrFUX8fXak");
const BING_SITE_VERIFICATION = (import.meta.env.VITE_BING_SITE_VERIFICATION ?? "");
const YANDEX_SITE_VERIFICATION = (import.meta.env.VITE_YANDEX_SITE_VERIFICATION ?? "");
const BAIDU_SITE_VERIFICATION = (import.meta.env.VITE_BAIDU_SITE_VERIFICATION ?? "");
const NAVER_SITE_VERIFICATION = (import.meta.env.VITE_NAVER_SITE_VERIFICATION ?? "");

const KEYWORDS = [
  "anime",
  ...SITE_ALIASES,
  "animeofficiel bande annonce", "animeofficiel trailer", "animeofficiel film", "animeofficiel série", "lovanet trailer", "lovanet bande annonce", "lovanet film", "lovanet série",
  "ree3franc trailer", "ree3franc bande annonce", "ree3franc film", "ree3franc série", "ree3franc anime",
  "manga animé",
  "sélection anime",
  "magasin manga",
  "Cinéma anime",
  "actus anime",
    "Game Station",
  "poster anime",
  "figurine anime",
  "manga",
].join(", ");
const FEED_LINKS = [
  { file: "rss.xml", title: "Central 20158 Actus RSS" },
  { file: "rss-selection.xml", title: "Central 20158 Sélection RSS" },
  { file: "rss-cinema.xml", title: "Central 20158 Cinéma RSS" },
  { file: "rss-prochainement.xml", title: "Central 20158 Prochaines sorties RSS" },
  { file: "rss-magasin.xml", title: "Central 20158 Magasin RSS" },
  { file: "rss-magasin-produits.xml", title: "Central 20158 Magasin produits RSS" },
  { file: "rss-magasin-numerique.xml", title: "Central 20158 Magasin numérique RSS" },
  { file: "rss-videos-courtes.xml", title: "Central 20158 Shorts et bandes-annonces RSS" },
  { file: "rss-moments.xml", title: "Central 20158 Moments RSS" },
  { file: "rss-monde.xml", title: "Central 20158 Monde RSS" },
  { file: "rss-partenaires.xml", title: "Central 20158 Partenaires RSS" },
  { file: "rss-contact.xml", title: "Central 20158 Contact RSS" },
  { file: "rss-centralc20158.xml", title: "Central 20158 Centralc20158 RSS" },
];

const BASE_OG_LOCALE: Record<string, string> = {
  fr: "fr_FR", en: "en_US", es: "es_ES", de: "de_DE",
  it: "it_IT", pt: "pt_BR", ja: "ja_JP", zh: "zh_CN",
};

function ogLocale(locale: string) {
  return BASE_OG_LOCALE[locale] ?? EXTRA_OG_LOCALE[locale as keyof typeof EXTRA_OG_LOCALE] ?? locale;
}

function localizedPath(route: string, locale: string) {
  const suffix = route === "/" ? "" : route;
  return locale === DEFAULT_LOCALE ? `${suffix || "/"}` : `/${locale}${suffix}`;
}

function breadcrumbFor(route: string, canonical: string) {
  const labels: Record<string, string> = {
    "/": "Central 20158",
    "/moments": "Moments Anime",
    "/monde": "Monde Central 20158",
    "/magasin": "Magasin",
    "/selection": "Sélection Anime",
    "/prochainement": "Bientôt -o- Nouveautés",
    "/cinema": "Cinéma",
    "/actus": "Actus",
    "/studio-ia": "Centralc20158",
    "/podium": "Classement",
    "/profil": "Espace client",
    "/login": "Connexion",
    "/connexion": "Connexion et inscription",
    "/nous-ecrire": "Contact",
    "/thematiques": "Central 20158",
    "/legals": "Mentions légales",
    "/partenaires": "Partenaires et services",
  };
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Central 20158", item: `${PRIMARY_SITE}/` },
      ...(route === "/"
        ? []
        : [{ "@type": "ListItem", position: 2, name: labels[route] || "Page Central 20158", item: canonical }]),
    ],
  };
}

export function LocalizedHead() {
  const { locale: selectedLocale } = useLocale();
  const location = useLocation();
  const pathLocale = localeFromPathname(location.pathname);
  // Localized URLs are authoritative. Unprefixed URLs always remain French,
  // regardless of the visitor's browser language.
  const locale = pathLocale ?? selectedLocale ?? detectLocale(location.search, undefined);
  const route = normalizeRoute(location.pathname);
  const seoParams = new URLSearchParams(location.search);
  const isShopPage = location.pathname.includes("/magasin");
  const isCatalogPage = location.pathname.includes("/selection");
  const isActualitesPage = location.pathname.includes("/actus");
  const deepSeoParam = isShopPage
    ? seoParams.get("product")
    : isCatalogPage
        ? seoParams.get("anime")
        : null;
  const deepSeoKey = isShopPage ? "product" : isCatalogPage ? "anime" : null;
  const deepSeoQuery = deepSeoParam && deepSeoKey ? `?${deepSeoKey}=${encodeURIComponent(deepSeoParam)}` : "";
  // The sign-in panel is shown on the home page; /login is the same page, so it
  // points search engines at the home page instead of competing with it.
  const isLoginAlias = route === "/login";
  const effectiveRoute = isLoginAlias ? "/" : route;
  const { title, description } = metaFor(locale, effectiveRoute);
  // Only pages that really are this route share its hreflang set; other paths
  // (Répertoire, trailer pages, 404) must not claim the home page's alternates.
  const bareSegments = location.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  const barePath = "/" + (pathLocale ? bareSegments.slice(1) : bareSegments).join("/");
  const isExactRoute = barePath === route || (route === "/" && barePath === "/");
  const isPrivatePage = barePath.startsWith("/profil") || barePath.startsWith("/admin") || barePath === "/reset-password" || barePath.startsWith("/.lovable");
  const robots = isPrivatePage ? "noindex,follow" : "index,follow,max-image-preview:large,max-video-preview:-1,max-snippet:-1";
  const socialImage = route === "/" ? HOME_SOCIAL_IMAGE : DEFAULT_SOCIAL_IMAGE;
  const canonicalPath = isLoginAlias ? localizedPath("/", locale) : (location.pathname.replace(/\/+$/, "") || "/");
  const canonical = `${PRIMARY_SITE}${canonicalPath}${deepSeoQuery}`;
  const alternateCanonicals = ALTERNATE_SITES.map((site) => `${site}${canonicalPath}${deepSeoQuery}`);
  const serviceRoutes = ["/", "/monde", "/magasin", "/cinema", "/actus", "/podium", "/thematiques", "/partenaires", "/connexion", "/nous-ecrire", "/legals"] as const;
  const serviceLinks = serviceRoutes.map((serviceRoute) => {
    const serviceMeta = metaFor(locale, serviceRoute);
    return {
      name: serviceMeta.title,
      description: serviceMeta.description,
      url: `${PRIMARY_SITE}${localizedPath(serviceRoute, locale)}`,
    };
  });

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        ...organizationNode(socialImage),
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Catalogue des services Central 20158",
          itemListElement: [
            { "@type": "Offer", name: "Magasin anime manga", url: `${PRIMARY_SITE}/magasin` },
            { "@type": "Offer", name: "Sélection anime", url: `${PRIMARY_SITE}/selection` },
            { "@type": "Offer", name: "Espace client", url: `${PRIMARY_SITE}/connexion` },
          ],
        },
      },
      {
        "@type": "WebSite",
        "@id": `${PRIMARY_SITE}/#website`,
        url: PRIMARY_SITE,
        name: "Central 20158",
        alternateName: [...SITE_ALIASES],
        description,
        inLanguage: HREFLANG_MAP[locale],
        publisher: { "@id": `${PRIMARY_SITE}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: `${PRIMARY_SITE}/selection?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "ItemList",
        "@id": `${PRIMARY_SITE}/#services`,
        name: "Services Central 20158",
        itemListOrder: "https://schema.org/ItemListOrderAscending",
        numberOfItems: serviceLinks.length,
        itemListElement: serviceLinks.map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: item.name,
          description: item.description,
          url: item.url,
        })),
      },
      ...serviceLinks.map((item) => ({
        "@type": "SiteNavigationElement",
        name: item.name,
        description: item.description,
        url: item.url,
      })),
      {
        "@type": "WebPage",
        "@id": `${canonical}#webpage`,
        name: title,
        headline: title,
        description,
        url: canonical,
        image: socialImage,
        inLanguage: HREFLANG_MAP[locale],
        isPartOf: { "@id": `${PRIMARY_SITE}/#website` },
        primaryImageOfPage: { "@type": "ImageObject", url: socialImage },
      },
      breadcrumbFor(effectiveRoute, canonical),
      ...(route === "/magasin" ? shopNodes(canonical) : []),
    ],
  };

  const pageOwnsCoreSeo = isActualitesPage || route === "/actus" || (isCatalogPage && !!deepSeoParam);

  return (
    <Helmet>
      <html lang={HREFLANG_MAP[locale]} dir={locale === "ar" ? "rtl" : "ltr"} />
      <title>{title}</title>
      {!pageOwnsCoreSeo && <meta name="description" key="localized-description" content={description} />}
      <meta name="keywords" content={KEYWORDS} />
      <meta name="robots" content={robots} />
      <meta name="googlebot" content={robots} />
      <meta name="author" content="Central 20158" />
      <meta name="publisher" content="Central 20158" />
      <meta name="news_keywords" content="anime, manga, Central 20158, Centralc20158, Cinéma anime" />
      {GOOGLE_SITE_VERIFICATION ? <meta name="google-site-verification" content={GOOGLE_SITE_VERIFICATION} /> : null}
      {BING_SITE_VERIFICATION ? <meta name="msvalidate.01" content={BING_SITE_VERIFICATION} /> : null}
      {YANDEX_SITE_VERIFICATION ? <meta name="yandex-verification" content={YANDEX_SITE_VERIFICATION} /> : null}
      {BAIDU_SITE_VERIFICATION ? <meta name="baidu-site-verification" content={BAIDU_SITE_VERIFICATION} /> : null}
      {NAVER_SITE_VERIFICATION ? <meta name="naver-site-verification" content={NAVER_SITE_VERIFICATION} /> : null}
      {!pageOwnsCoreSeo && <link rel="canonical" href={canonical} />}
      {alternateCanonicals.map((href) => (
        <link key={`domain-alt-${href}`} rel="alternate" href={href} />
      ))}
      {FEED_LINKS.map((feed) => (
        <link key={feed.file} rel="alternate" type="application/rss+xml" title={feed.title} href={`${PRIMARY_SITE}/${feed.file}`} />
      ))}
      <link rel="alternate" type="application/atom+xml" title="Central 20158 Actus Atom" href={`${PRIMARY_SITE}/atom.xml`} />
      <link rel="alternate" type="text/x-opml" title="Central 20158 Tous les flux" href={`${PRIMARY_SITE}/feeds.opml`} />
      <link rel="sitemap" type="application/xml" href={`${PRIMARY_SITE}/sitemap.xml`} />
      <meta property="og:site_name" content="Central 20158" />
      <meta property="og:type" content={route === "/actus" ? "article" : "website"} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={socialImage} />
      <meta property="og:image:secure_url" content={socialImage} />
      <meta property="og:image:type" content="image/png" />
      <meta property="og:image:width" content={String(SEARCH_IMAGE_WIDTH)} />
      <meta property="og:image:height" content={String(SEARCH_IMAGE_HEIGHT)} />
      <meta property="og:locale" content={ogLocale(locale)} />
      {SUPPORTED_LOCALES.filter((l) => l !== locale).map((l) => (
        <meta key={`ogalt-${l}`} property="og:locale:alternate" content={ogLocale(l)} />
      ))}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={socialImage} />
      {(isExactRoute || isLoginAlias) && SUPPORTED_LOCALES.map((l) => (
        <link key={`hreflang-${l}`} rel="alternate" hrefLang={HREFLANG_MAP[l]} href={`${PRIMARY_SITE}${localizedPath(effectiveRoute, l)}`} />
      ))}
      {(isExactRoute || isLoginAlias) && <link rel="alternate" hrefLang="x-default" href={`${PRIMARY_SITE}${effectiveRoute === "/" ? "/" : effectiveRoute}`} />}
      <script type="application/ld+json">{JSON.stringify(graph)}</script>
    </Helmet>
  );
}
