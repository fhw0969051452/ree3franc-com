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
import { getSiteOrigin } from "@/lib/siteOrigin";

const PRIMARY_SITE = getSiteOrigin();
const ALTERNATE_SITES: string[] = [];
const HOME_SOCIAL_IMAGE = `${PRIMARY_SITE}/ree3franc-social-home.jpg`;
const DEFAULT_SOCIAL_IMAGE = `${PRIMARY_SITE}/favicon.png`;
const LOGO = `${PRIMARY_SITE}/favicon.png`;
const GOOGLE_SITE_VERIFICATION = (import.meta.env.VITE_GOOGLE_SITE_VERIFICATION ?? "");
const BING_SITE_VERIFICATION = (import.meta.env.VITE_BING_SITE_VERIFICATION ?? "");
const YANDEX_SITE_VERIFICATION = (import.meta.env.VITE_YANDEX_SITE_VERIFICATION ?? "");
const BAIDU_SITE_VERIFICATION = (import.meta.env.VITE_BAIDU_SITE_VERIFICATION ?? "");
const NAVER_SITE_VERIFICATION = (import.meta.env.VITE_NAVER_SITE_VERIFICATION ?? "");

const KEYWORDS = [
  "anime",
  "ree3franc",
  "ree3franc.com",
  "manga animé",
  "sélection anime",
  "magasin manga",
  "Cinéma anime",
  "actus anime",
  "gaming anime",
  "Game Station",
  "Studio IA",
  "poster anime",
  "figurine anime",
  "manga",
].join(", ");

function localizedPath(route: string, locale: string) {
  const suffix = route === "/" ? "" : route;
  return locale === DEFAULT_LOCALE ? `${suffix || "/"}` : `/${locale}${suffix}`;
}

function breadcrumbFor(route: string, canonical: string) {
  const labels: Record<string, string> = {
    "/": "Accueil ree3franc",
    "/moments": "Moments Anime",
    "/monde": "Monde ree3franc",
    "/magasin": "Magasin",
    "/selection": "Sélection Anime",
    "/prochainement": "Anime prochainement",
    "/cinema": "Cinéma",
    "/actus": "Actus",
    "/studio-ia": "Studio IA",
    "/podium": "Podium",
    "/profil": "Espace client",
    "/login": "Connexion",
    "/nous-ecrire": "Nous écrire",
    "/legals": "Mentions légales",
  };
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "ree3franc", item: `${PRIMARY_SITE}/` },
      ...(route === "/"
        ? []
        : [{ "@type": "ListItem", position: 2, name: labels[route] || "Page ree3franc", item: canonical }]),
    ],
  };
}

export function LocalizedHead() {
  const location = useLocation();
  const pathLocale = localeFromPathname(location.pathname);
  // Localized URLs are authoritative. Unprefixed URLs always remain French,
  // regardless of the visitor's browser language.
  const locale = pathLocale ?? detectLocale(location.search, undefined);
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
  const { title, description } = metaFor(locale, route);
  const socialImage = route === "/" ? HOME_SOCIAL_IMAGE : DEFAULT_SOCIAL_IMAGE;
  const canonicalPath = localizedPath(route, locale);
  const canonical = `${PRIMARY_SITE}${canonicalPath}${deepSeoQuery}`;
  const alternateCanonicals = ALTERNATE_SITES.map((site) => `${site}${canonicalPath}${deepSeoQuery}`);
  const serviceLinks = [
    { name: "Accueil ree3franc", description: "Toute la culture anime et manga sur ree3franc : cinéma, prochaines sorties, sélections, Game Station, jeux et avantages à venir.", url: `${PRIMARY_SITE}/` },
    { name: "Monde ree3franc", description: "Explorez le Monde ree3franc : univers anime, manga et pop culture japonaise, découvertes et rubriques à parcourir.", url: `${PRIMARY_SITE}/monde` },
    { name: "Magasin ree3franc", description: "Magasin ree3franc : posters, figurines, vêtements et objets collectors anime et manga, avec le Hub 3D à explorer.", url: `${PRIMARY_SITE}/magasin` },
    { name: "Cinéma ree3franc", description: "Cinéma ree3franc : bandes-annonces de films, séries et animés de toutes les plateformes, en plusieurs langues.", url: `${PRIMARY_SITE}/cinema` },
    { name: "Actus nouveautés", description: "Actus ree3franc : toute l'actualité anime, manga, cinéma et gaming, nouveautés et articles mis à jour chaque jour.", url: `${PRIMARY_SITE}/actus` },
    { name: "Podium ree3franc", description: "Podium ree3franc : classement de la communauté, vidéos à la une et meilleurs moments anime, manga et gaming.", url: `${PRIMARY_SITE}/podium` },
    { name: "Support client ree3franc", description: "Support client et assistance technique pour la communauté ree3franc.", url: `${PRIMARY_SITE}/nous-ecrire` },
    { name: "Informations légales ree3franc", description: "Informations légales et politique de confidentialité dédiées à ree3franc.", url: `${PRIMARY_SITE}/legals` },
  ];

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${PRIMARY_SITE}/#organization`,
        name: "ree3franc",
        url: PRIMARY_SITE,
        logo: LOGO,
        image: socialImage,
        sameAs: ALTERNATE_SITES,
        contactPoint: [
          {
            "@type": "ContactPoint",
            contactType: "customer support",
            url: `${PRIMARY_SITE}/nous-ecrire`,
            availableLanguage: ["fr", "en"],
            areaServed: ["FR", "EU"],
            serviceType: "Support plateforme et compte client",
          },
          {
            "@type": "ContactPoint",
            contactType: "sales",
            url: `${PRIMARY_SITE}/magasin`,
            availableLanguage: ["fr", "en"],
            areaServed: ["FR", "EU"],
            serviceType: "Magasin manga et produits collectors",
          },
          {
            "@type": "ContactPoint",
            contactType: "technical support",
            url: `${PRIMARY_SITE}/login`,
            availableLanguage: ["fr", "en"],
            areaServed: ["FR", "EU"],
            serviceType: "Authentification et acces espace client",
          },
        ],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Catalogue des services ree3franc",
          itemListElement: [
            { "@type": "Offer", name: "Magasin anime manga", url: `${PRIMARY_SITE}/magasin` },
            { "@type": "Offer", name: "Sélection anime", url: `${PRIMARY_SITE}/selection` },
            { "@type": "Offer", name: "Espace client", url: `${PRIMARY_SITE}/profil` },
          ],
        },
      },
      {
        "@type": "WebSite",
        "@id": `${PRIMARY_SITE}/#website`,
        url: PRIMARY_SITE,
        name: "ree3franc",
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
        name: "Services ree3franc",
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
      breadcrumbFor(route, canonical),
    ],
  };

  const pageOwnsCoreSeo = isActualitesPage || route === "/actus" || (isCatalogPage && !!deepSeoParam);

  return (
    <Helmet>
      <html lang={HREFLANG_MAP[locale]} />
      <title>{title}</title>
      {!pageOwnsCoreSeo && <meta name="description" key="localized-description" content={description} />}
      <meta name="keywords" content={KEYWORDS} />
      <meta name="robots" content="index,follow,max-image-preview:large,max-video-preview:-1,max-snippet:-1" />
      <meta name="googlebot" content="index,follow,max-image-preview:large,max-video-preview:-1,max-snippet:-1" />
      <meta name="author" content="ree3franc" />
      <meta name="publisher" content="ree3franc" />
      <meta name="news_keywords" content="anime, manga, ree3franc, gaming, Game Station, Studio IA, Cinéma anime" />
      {GOOGLE_SITE_VERIFICATION ? <meta name="google-site-verification" content={GOOGLE_SITE_VERIFICATION} /> : null}
      {BING_SITE_VERIFICATION ? <meta name="msvalidate.01" content={BING_SITE_VERIFICATION} /> : null}
      {YANDEX_SITE_VERIFICATION ? <meta name="yandex-verification" content={YANDEX_SITE_VERIFICATION} /> : null}
      {BAIDU_SITE_VERIFICATION ? <meta name="baidu-site-verification" content={BAIDU_SITE_VERIFICATION} /> : null}
      {NAVER_SITE_VERIFICATION ? <meta name="naver-site-verification" content={NAVER_SITE_VERIFICATION} /> : null}
      <meta name="alternate-domains" content={ALTERNATE_SITES.join(", ")} />
      {!pageOwnsCoreSeo && <link rel="canonical" href={canonical} />}
      {alternateCanonicals.map((href) => (
        <link key={`domain-alt-${href}`} rel="alternate" href={href} />
      ))}
      <link rel="alternate" type="application/rss+xml" title="ree3franc Actus RSS" href={`${PRIMARY_SITE}/rss.xml`} />
      <link rel="alternate" type="application/atom+xml" title="ree3franc Actus Atom" href={`${PRIMARY_SITE}/atom.xml`} />
      <link rel="sitemap" type="application/xml" href={`${PRIMARY_SITE}/sitemap.xml`} />
      <meta property="og:site_name" content="ree3franc" />
      <meta property="og:type" content={route === "/actus" ? "article" : "website"} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={socialImage} />
      <meta property="og:image:secure_url" content={socialImage} />
      <meta property="og:image:type" content={route === "/" ? "image/jpeg" : "image/png"} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:locale" content={
        locale === "fr" ? "fr_FR"
        : locale === "en" ? "en_US"
        : locale === "es" ? "es_ES"
        : locale === "de" ? "de_DE"
        : locale === "it" ? "it_IT"
        : locale === "pt" ? "pt_BR"
        : locale === "ja" ? "ja_JP"
        : "zh_CN"
      } />
      {SUPPORTED_LOCALES.filter((l) => l !== locale).map((l) => (
        <meta key={`ogalt-${l}`} property="og:locale:alternate" content={
          l === "fr" ? "fr_FR"
          : l === "en" ? "en_US"
          : l === "es" ? "es_ES"
          : l === "de" ? "de_DE"
          : l === "it" ? "it_IT"
          : l === "pt" ? "pt_BR"
          : l === "ja" ? "ja_JP"
          : "zh_CN"
        } />
      ))}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={socialImage} />
      {SUPPORTED_LOCALES.map((l) => (
        <link key={`hreflang-${l}`} rel="alternate" hrefLang={HREFLANG_MAP[l]} href={`${PRIMARY_SITE}${localizedPath(route, l)}`} />
      ))}
      <link rel="alternate" hrefLang="x-default" href={`${PRIMARY_SITE}${route === "/" ? "/" : route}`} />
      <script type="application/ld+json">{JSON.stringify(graph)}</script>
    </Helmet>
  );
}
