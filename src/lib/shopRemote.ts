import { supabase } from "@/integrations/supabase/client";
import type { ShopProduct } from "@/data/shopProducts";
import { saveManualProducts } from "@/data/generatedProducts";
import { saveBanners, saveAppearance, loadAppearance, saveMarketplaceConfigs, SHOP_STORE_EVENT, type Order, type ShopBanner } from "@/lib/shopStore";

// Les tables boutique ne sont pas encore dans les types générés.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

/** Récupère catalogue, bannières et apparence publics et les met en cache local. */
export const syncShopFromRemote = async () => {
  try {
    const [products, settings] = await Promise.all([
      db.from("shop_products").select("id,data").order("created_at", { ascending: false }),
      db.from("shop_settings").select("key,value"),
    ]);
    if (!products.error && products.data?.length) saveManualProducts(products.data.map((r: { data: ShopProduct }) => r.data));
    if (!settings.error && settings.data) {
      const map = Object.fromEntries(settings.data.map((r: { key: string; value: unknown }) => [r.key, r.value]));
      if (Array.isArray(map.banners)) saveBanners(map.banners as ShopBanner[]);
      if (map.marketplaces) saveMarketplaceConfigs(map.marketplaces as Record<string, never>);
      if (map.appearance) saveAppearance({ ...loadAppearance(), ...(map.appearance as object) });
    }
    window.dispatchEvent(new Event(SHOP_STORE_EVENT));
  } catch { /* hors ligne : cache local */ }
};

export const remoteSaveProduct = async (p: ShopProduct) => db.from("shop_products").upsert({ id: p.id, data: p });
export const remoteDeleteProduct = async (id: string) => db.from("shop_products").delete().eq("id", id);
export const remoteSaveSetting = async (key: "banners" | "appearance" | "marketplaces", value: unknown) => db.from("shop_settings").upsert({ key, value });

export const remoteLoadOrders = async (): Promise<Order[]> => {
  const { data, error } = await db.from("shop_orders").select("*").order("created_at", { ascending: false }).limit(500);
  if (error || !data) return [];
  return data.map((r: Record<string, unknown>) => ({
    id: r.id, createdAt: r.created_at, total: Number(r.total), status: r.status, payment: r.payment,
    customer: r.customer, lines: r.lines, note: r.note ?? undefined,
  })) as Order[];
};
export const remoteSetOrderStatus = async (id: string, status: Order["status"]) => db.from("shop_orders").update({ status }).eq("id", id);

/** Envoie une image/vidéo dans le stockage public `shop-media` (admin uniquement). */
export const uploadShopMedia = async (file: Blob, ext: string): Promise<string | null> => {
  const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("shop-media").upload(path, file, { contentType: file.type || undefined, cacheControl: "31536000" });
  if (error) return null;
  return supabase.storage.from("shop-media").getPublicUrl(path).data.publicUrl;
};
