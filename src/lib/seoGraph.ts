import { MARKETPLACES, marketplacesOfKind } from "../data/marketplaces";
import { SITE_ALIASES } from "./siteAliases";

/** Pure JSON-LD builders shared by the runtime head (LocalizedHead) and the static prerender. */
export const SITE_URL = "https://animeofficiel.com";
export const BRAND_LOGO = `${SITE_URL}/central-app-512-v28.png`;

export const PAYMENT_METHODS = [
  "Visa", "Mastercard", "American Express", "Carte Bancaire (CB)", "PayPal", "Stripe",
  "Apple Pay", "Google Pay", "Virement bancaire", "Paiement à la livraison",
];

/** Every domain / spelling the brand is known under, declared as the same entity. */
export const ALIAS_DOMAINS = SITE_ALIASES
  .filter((a) => /^[a-z0-9-]+(\.[a-z]{2,})+$/.test(a) && a !== "ree-3.com")
  .map((a) => `https://${a}`);

export const SOCIAL_PROFILES = ["https://www.youtube.com/channel/UC0T9pcWA9_lpdB6-ZucZYmw"];

export function organizationNode(image: string) {
  return {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "Central 20158",
    alternateName: [...SITE_ALIASES],
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: BRAND_LOGO, width: 512, height: 512 },
    image,
    sameAs: [...ALIAS_DOMAINS, ...SOCIAL_PROFILES],
    paymentAccepted: PAYMENT_METHODS.join(", "),
    currenciesAccepted: "EUR, USD, GBP",
    contactPoint: [
      { "@type": "ContactPoint", contactType: "customer support", url: `${SITE_URL}/nous-ecrire`, availableLanguage: ["fr", "en"], areaServed: ["FR", "EU", "WORLD"] },
      { "@type": "ContactPoint", contactType: "sales", url: `${SITE_URL}/magasin`, availableLanguage: ["fr", "en"], areaServed: ["FR", "EU", "WORLD"] },
    ],
  };
}

/** Magasin: the main store plus the physical and digital marketplace storefronts. */
export function shopNodes(pageUrl: string) {
  const entry = (m: (typeof MARKETPLACES)[number]) => ({
    "@type": "OfferCatalog",
    "@id": `${SITE_URL}/magasin#${m.id}`,
    name: `${m.label} — Central 20158`,
    description: m.tagline,
    url: `${SITE_URL}/magasin#${m.id}`,
    sameAs: `https://${m.domain}`,
    image: `https://www.google.com/s2/favicons?domain=${m.domain}&sz=128`,
  });
  const physical = marketplacesOfKind("physical").map(entry);
  const digital = marketplacesOfKind("digital").map(entry);
  return [
    {
      "@type": "OnlineStore",
      "@id": `${SITE_URL}/magasin#store`,
      name: "Boutique Central 20158",
      url: pageUrl,
      logo: BRAND_LOGO,
      image: BRAND_LOGO,
      parentOrganization: { "@id": `${SITE_URL}/#organization` },
      paymentAccepted: PAYMENT_METHODS.join(", "),
      currenciesAccepted: "EUR, USD, GBP",
      areaServed: "Worldwide",
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Marketplaces partenaires",
        itemListElement: [
          { "@type": "OfferCatalog", name: "Marketplaces produits", itemListElement: physical },
          { "@type": "OfferCatalog", name: "Marketplaces contenu numérique (jeux, logiciels, cartes cadeaux)", itemListElement: digital },
        ],
      },
    },
    {
      "@type": "ItemList",
      "@id": `${SITE_URL}/magasin#marketplaces`,
      name: "Marketplaces partenaires Central 20158",
      numberOfItems: MARKETPLACES.length,
      itemListElement: MARKETPLACES.map((m, i) => ({ "@type": "ListItem", position: i + 1, name: m.label, url: `${SITE_URL}/magasin#${m.id}` })),
    },
  ];
}
