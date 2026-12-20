import { MARKETPLACES, marketplacesOfKind } from "../data/marketplaces";
import { SITE_ALIASES } from "./siteAliases";
import { cleanSearchMetadata, SITE_BRAND } from "./seoI18n";

/** Pure JSON-LD builders shared by the runtime head (LocalizedHead) and the static prerender. */
export const SITE_URL = "https://gtgwhte.com";
export const BRAND_LOGO = `${SITE_URL}/central-app-512-v45.png`;

export const SOCIAL_PROFILES = ["https://www.youtube.com/channel/UC0T9pcWA9_lpdB6-ZucZYmw"];

export function organizationNode(image: string) {
  return {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_BRAND,
    alternateName: [...SITE_ALIASES],
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      "@id": `${BRAND_LOGO}#logo`,
      url: BRAND_LOGO,
      contentUrl: BRAND_LOGO,
      width: 512,
      height: 512,
    },
    image,
    sameAs: [...SOCIAL_PROFILES],
  };
}

/** Magasin: the main store plus the physical and digital marketplace storefronts. */
export function shopNodes(pageUrl: string) {
  const entry = (m: (typeof MARKETPLACES)[number]) => ({
    "@type": "OfferCatalog",
    "@id": `${SITE_URL}/magasin#${m.id}`,
    name: cleanSearchMetadata(`${m.label} — ${SITE_BRAND}`),
    url: `${SITE_URL}/magasin#${m.id}`,
  });
  const physical = marketplacesOfKind("physical").map(entry);
  const digital = marketplacesOfKind("digital").map(entry);
  return [
    {
      "@type": "OnlineStore",
      "@id": `${SITE_URL}/magasin#store`,
      name: `Boutique ${SITE_BRAND}`,
      url: pageUrl,
      logo: BRAND_LOGO,
      image: BRAND_LOGO,
      parentOrganization: { "@id": `${SITE_URL}/#organization` },
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Marketplaces externes répertoriées",
        itemListElement: [
          { "@type": "OfferCatalog", name: "Marketplaces produits", itemListElement: physical },
          { "@type": "OfferCatalog", name: "Marketplaces contenu numérique (jeux, logiciels, cartes cadeaux)", itemListElement: digital },
        ],
      },
    },
    {
      "@type": "ItemList",
      "@id": `${SITE_URL}/magasin#marketplaces`,
      name: `Marketplaces externes répertoriées ${SITE_BRAND}`,
      numberOfItems: MARKETPLACES.length,
      itemListElement: MARKETPLACES.map((m, i) => ({ "@type": "ListItem", position: i + 1, name: m.label, url: `${SITE_URL}/magasin#${m.id}` })),
    },
  ];
}
