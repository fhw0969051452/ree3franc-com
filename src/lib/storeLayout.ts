/**
 * Mise en page de chaque boutique (Central 20158 et chaque enseigne).
 * Les blocs par défaut sont définis ici (modifiables depuis le chat) ;
 * la version publiée depuis l'interface de la boutique est stockée dans
 * site_appearance (ligne "store_layout:<id>") et lue par tous les visiteurs.
 */
import { supabase } from "@/integrations/supabase/client";

export type StoreBlockType = "hero" | "products" | "promos" | "trust" | "text" | "cta";
export type StoreBlock = { id: string; type: StoreBlockType; title?: string; body?: string; visible: boolean; columns?: number };
export type StoreLook = { accent?: string; radius: number; dense: boolean; glass: "pearl" | "clear" };
export type StoreLayout = { blocks: StoreBlock[]; look: StoreLook };

export const BLOCK_LABELS: Record<StoreBlockType, string> = {
  hero: "Bannière", products: "Produits", promos: "Promotions", trust: "Garanties", text: "Texte", cta: "Bouton boutique",
};

/** Blocs par défaut communs ; un bloc propre à une boutique s'ajoute dans STORE_OVERRIDES. */
const BASE_BLOCKS: StoreBlock[] = [
  { id: "hero", type: "hero", visible: true },
  { id: "promos", type: "promos", title: "Promotions du moment", visible: true },
  { id: "products", type: "products", title: "Toute la sélection", visible: true, columns: 5 },
  { id: "trust", type: "trust", visible: true },
  { id: "cta", type: "cta", visible: true },
];
const STORE_OVERRIDES: Record<string, Partial<StoreLayout>> = {};

export const defaultStoreLayout = (storeId: string): StoreLayout => ({
  blocks: (STORE_OVERRIDES[storeId]?.blocks ?? BASE_BLOCKS).map(b => ({ ...b })),
  look: { radius: 18, dense: false, glass: "pearl", ...STORE_OVERRIDES[storeId]?.look },
});

export const moveBlock = (blocks: StoreBlock[], index: number, delta: -1 | 1): StoreBlock[] => {
  const to = index + delta;
  if (index < 0 || index >= blocks.length || to < 0 || to >= blocks.length) return blocks;
  const next = [...blocks];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
};

export const addBlock = (blocks: StoreBlock[], type: StoreBlockType): StoreBlock[] =>
  [...blocks, { id: `${type}-${Date.now().toString(36)}`, type, visible: true, title: type === "text" ? "Nouveau texte" : undefined, columns: type === "products" ? 5 : undefined }];

/** Garde une mise en page publiée valide, sinon revient aux blocs par défaut. */
export const sanitizeLayout = (storeId: string, raw: unknown): StoreLayout => {
  const base = defaultStoreLayout(storeId);
  const v = raw as Partial<StoreLayout> | null;
  const blocks = Array.isArray(v?.blocks) ? v!.blocks.filter(b => b && typeof b.id === "string" && b.type in BLOCK_LABELS) : [];
  return { blocks: blocks.length ? blocks : base.blocks, look: { ...base.look, ...(v?.look ?? {}) } };
};

const row = (storeId: string) => `store_layout:${storeId}`;
export const loadStoreLayout = async (storeId: string): Promise<StoreLayout> => {
  const { data } = await supabase.from("site_appearance").select("value").eq("id", row(storeId)).maybeSingle();
  return sanitizeLayout(storeId, data?.value);
};
export const publishStoreLayout = async (storeId: string, layout: StoreLayout) => {
  const { error } = await supabase.from("site_appearance").upsert({ id: row(storeId), value: layout as never, updated_at: new Date().toISOString() });
  return !error;
};
