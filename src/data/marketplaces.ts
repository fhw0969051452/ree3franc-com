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
  { id: "cdiscount", label: "Cdiscount", kind: "physical", color: "#0a3d91", gradient: "linear-gradient(120deg,#0a3d91,#1565c0 60%,#4fc3f7)", domain: "cdiscount.com", tagline: "Les bons plans multimédia, maison et mode" },
  { id: "banggood", label: "Banggood", kind: "physical", color: "#ff6a00", gradient: "linear-gradient(120deg,#c2410c,#ff6a00 60%,#fcd34d)", domain: "banggood.com", tagline: "Gadgets, high-tech et loisirs créatifs" },
  { id: "fnac", label: "Fnac", kind: "physical", color: "#e1a600", gradient: "linear-gradient(120deg,#1f1f1f,#4a3b00 55%,#e1a600)", domain: "fnac.com", tagline: "Culture, livres, jeux et high-tech" },
  { id: "eneba", label: "Eneba", kind: "digital", color: "#7c3aed", gradient: "linear-gradient(120deg,#2e1065,#6d28d9 60%,#c084fc)", domain: "eneba.com", tagline: "Clés de jeux, cartes cadeaux et logiciels au meilleur prix" },
  { id: "g2a", label: "G2A", kind: "digital", color: "#f05f22", gradient: "linear-gradient(120deg,#1f2937,#f05f22 70%,#fdba74)", domain: "g2a.com", tagline: "Jeux PC et consoles, cartes prépayées, abonnements" },
  { id: "kinguin", label: "Kinguin", kind: "digital", color: "#f59e0b", gradient: "linear-gradient(120deg,#111827,#92400e 55%,#f59e0b)", domain: "kinguin.net", tagline: "Clés de jeux numériques et logiciels" },
  { id: "instantgaming", label: "Instant Gaming", kind: "digital", color: "#ff5400", gradient: "linear-gradient(120deg,#0f172a,#b91c1c 55%,#ff5400)", domain: "instant-gaming.com", tagline: "Jeux vidéo dématérialisés à prix réduits" },
  { id: "gamivo", label: "GAMIVO", kind: "digital", color: "#00a3ff", gradient: "linear-gradient(120deg,#082f49,#0369a1 55%,#38bdf8)", domain: "gamivo.com", tagline: "Clés de jeux, logiciels et cartes cadeaux" },
  { id: "fanatical", label: "Fanatical", kind: "digital", color: "#f97316", gradient: "linear-gradient(120deg,#1c1917,#ea580c 65%,#fdba74)", domain: "fanatical.com", tagline: "Bundles de jeux Steam et offres exclusives" },
  { id: "humble", label: "Humble Bundle", kind: "digital", color: "#cc2929", gradient: "linear-gradient(120deg,#3b0a0a,#cc2929 60%,#fca5a5)", domain: "humblebundle.com", tagline: "Jeux, livres et logiciels, au profit d'associations" },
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
