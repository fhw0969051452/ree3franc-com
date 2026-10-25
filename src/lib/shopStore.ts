/** Stockage local de la boutique : bannières, apparence et commandes. */
export type ShopBanner = { id: string; image: string; title: string; subtitle: string; link?: string };
export type ShopAppearance = {
  accent: string;
  heroHeight: number;
  cardRadius: number;
  dense: boolean;
  bgColor: string;
  bgImage?: string;
  bgVideo?: string;
  frameWidth: number;
  storeTitle: string;
  storeSubtitle: string;
  showHero: boolean;
  showCampaignBanner: boolean;
  showTrust: boolean;
};
export type OrderLine = { id: string; name: string; price: number; qty: number; marketplace?: string; affiliateUrl?: string };
export type Order = {
  id: string; createdAt: string; total: number; status: "pending_payment" | "paid" | "shipped" | "cancelled";
  customer: { name: string; email: string; phone: string; address: string; city: string; zip: string; country: string };
  payment: "card" | "paypal" | "transfer" | "cod";
  paypalOrderId?: string;
  note?: string; lines: OrderLine[]; couponDiscountCents?: number; giftCardDiscountCents?: number;
};

const BANNERS_KEY = "lovanet:shop:banners";
const LOOK_KEY = "lovanet:shop:appearance";
const ORDERS_KEY = "lovanet:orders:v1";
export const SHOP_STORE_EVENT = "lovanet:shop-store";

const read = <T,>(key: string, fallback: T): T => {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
};
const write = (key: string, value: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(value)); window.dispatchEvent(new Event(SHOP_STORE_EVENT)); } catch { /* quota */ }
};

export const DEFAULT_APPEARANCE: ShopAppearance = {
  accent: "#e62e04",
  heroHeight: 280,
  cardRadius: 14,
  dense: false,
  bgColor: "#1e293b",
  frameWidth: 1180,
  storeTitle: "Boutique Central 20158",
  storeSubtitle: "Notre boutique officielle · paiement sécurisé par carte, PayPal, virement",
  showHero: true,
  showCampaignBanner: true,
  showTrust: true,
};
export const loadBanners = () => read<ShopBanner[]>(BANNERS_KEY, []);
export const saveBanners = (list: ShopBanner[]) => write(BANNERS_KEY, list);
export const loadAppearance = () => ({ ...DEFAULT_APPEARANCE, ...read<Partial<ShopAppearance>>(LOOK_KEY, {}) });
export const saveAppearance = (value: ShopAppearance) => write(LOOK_KEY, value);
export const loadOrders = () => read<Order[]>(ORDERS_KEY, []);
export const saveOrders = (list: Order[]) => write(ORDERS_KEY, list);
export const addOrder = (order: Order) => saveOrders([order, ...loadOrders()]);

/** Réduit une image locale en data URL JPEG pour la garder dans le navigateur. */
export const fileToDataUrl = (file: File, maxSide = 1100, quality = 0.82) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onerror = () => reject(new Error("Lecture impossible"));
  reader.onload = () => {
    const img = new Image();
    img.onerror = () => reject(new Error("Image invalide"));
    img.onload = () => {
      const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * ratio); canvas.height = Math.round(img.height * ratio);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.src = String(reader.result);
  };
  reader.readAsDataURL(file);
});

export const updateOrder = (id: string, patch: Partial<Order>) => saveOrders(loadOrders().map(o => (o.id === id ? { ...o, ...patch } : o)));

/** Réglages par marketplace : lien d'affiliation de la boutique, bannière personnalisée, accroche. */
export type MarketplaceConfig = { url?: string; banner?: string; tagline?: string };
const MKT_KEY = "lovanet:shop:marketplaces";
export const loadMarketplaceConfigs = () => read<Record<string, MarketplaceConfig>>(MKT_KEY, {});
export const saveMarketplaceConfigs = (v: Record<string, MarketplaceConfig>) => write(MKT_KEY, v);
