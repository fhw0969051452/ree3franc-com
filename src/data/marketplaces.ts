export type Marketplace = "own" | "aliexpress" | "amazon" | "ebay" | "temu" | "etsy" | "rakuten" | "cdiscount";

export const MARKETPLACES: { id: Marketplace; label: string; color: string }[] = [
  { id: "own", label: "Boutique Central 20158", color: "#7c3aed" },
  { id: "aliexpress", label: "AliExpress", color: "#e62e04" },
  { id: "amazon", label: "Amazon", color: "#ff9900" },
  { id: "ebay", label: "eBay", color: "#0064d2" },
  { id: "temu", label: "Temu", color: "#fb7701" },
  { id: "etsy", label: "Etsy", color: "#f1641e" },
  { id: "rakuten", label: "Rakuten", color: "#bf0000" },
  { id: "cdiscount", label: "Cdiscount", color: "#0a3d91" },
];

export const marketplaceMeta = (id?: Marketplace) => MARKETPLACES.find(m => m.id === (id ?? "own")) ?? MARKETPLACES[0];

/** Déduit la marketplace d'un lien d'affiliation. */
export const detectMarketplace = (url?: string): Marketplace | undefined => {
  if (!url) return undefined;
  const u = url.toLowerCase();
  if (u.includes("aliexpress") || u.includes("s.click.aliexpress")) return "aliexpress";
  if (u.includes("amazon.") || u.includes("amzn.")) return "amazon";
  if (u.includes("ebay.")) return "ebay";
  if (u.includes("temu.")) return "temu";
  if (u.includes("etsy.")) return "etsy";
  if (u.includes("rakuten.")) return "rakuten";
  if (u.includes("cdiscount.")) return "cdiscount";
  return undefined;
};
