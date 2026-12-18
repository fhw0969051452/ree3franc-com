export type Marketplace =
  | "own"
  | "aliexpress" | "amazon" | "cdiscount" | "banggood" | "fnac"
  | "eneba" | "g2a" | "kinguin" | "instantgaming" | "gamivo" | "fanatical" | "humble";

export type MarketplaceKind = "physical" | "digital";

export type MarketplaceMeta = {
  id: Marketplace;
  label: string;
  kind: MarketplaceKind;
  color: string;
  /** Dégradé de la bannière de la vitrine. */
  gradient: string;
  domain: string;
  tagline: string;
};

export const MARKETPLACES: MarketplaceMeta[] = [
  { id: "aliexpress", label: "AliExpress", kind: "physical", color: "#e62e04", gradient: "linear-gradient(120deg,#e62e04,#ff6a00 60%,#ffb199)", domain: "aliexpress.com", tagline: "Des millions de produits à petit prix, livrés partout" },
  { id: "amazon", label: "Amazon", kind: "physical", color: "#ff9900", gradient: "linear-gradient(120deg,#131a22,#232f3e 55%,#ff9900)", domain: "amazon.fr", tagline: "Livraison rapide, large choix, retours faciles" },
];

const OWN: MarketplaceMeta = { id: "own", label: "Boutique Central 20158", kind: "physical", color: "#7c3aed", gradient: "linear-gradient(120deg,#4c1d95,#7c3aed 60%,#c4b5fd)", domain: "ree-3.com", tagline: "Notre sélection" };

export const marketplaceMeta = (id?: Marketplace | string): MarketplaceMeta => MARKETPLACES.find(m => m.id === id) ?? OWN;
export const marketplacesOfKind = (kind: MarketplaceKind) => MARKETPLACES.filter(m => m.kind === kind);

/** Logo de la marque (favicon haute résolution), avec repli sur une pastille texte. */
export const marketplaceLogoUrl = (m: MarketplaceMeta) => `https://www.google.com/s2/favicons?domain=${m.domain}&sz=128`;

const HOSTS: [string, Marketplace][] = [
  ["aliexpress", "aliexpress"], ["amazon.", "amazon"], ["amzn.", "amazon"], ["cdiscount", "cdiscount"], ["banggood", "banggood"], ["fnac.", "fnac"],
  ["eneba", "eneba"], ["g2a.", "g2a"], ["kinguin", "kinguin"], ["instant-gaming", "instantgaming"], ["gamivo", "gamivo"],
  ["fanatical", "fanatical"], ["humblebundle", "humble"],
];
/** Déduit la marketplace d'un lien d'affiliation. */
export const detectMarketplace = (url?: string): Marketplace | undefined => {
  if (!url) return undefined;
  const u = url.toLowerCase();
  return HOSTS.find(([h]) => u.includes(h))?.[1];
};
