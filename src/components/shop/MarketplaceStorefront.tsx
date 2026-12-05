import { useRef, useState } from "react";
import { ExternalLink, ImagePlus, Pencil, Plus, Trash2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { marketplaceLogoUrl, type MarketplaceMeta } from "@/data/marketplaces";
import type { ShopProduct } from "@/data/shopProducts";
import { fileToDataUrl, type MarketplaceConfig, type ShopAppearance } from "@/lib/shopStore";
import { uploadShopMedia } from "@/lib/shopRemote";
import { ProductCard } from "./ProductGrid";

export const MarketplaceLogo = ({ m, size = 48 }: { m: MarketplaceMeta; size?: number }) => {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <span className="grid place-items-center rounded-xl text-lg font-black text-white" style={{ width: size, height: size, background: m.color }} aria-label={m.label}>{m.label[0]}</span>
  ) : (
    <img src={marketplaceLogoUrl(m)} alt={`Logo ${m.label}`} width={size} height={size} loading="lazy" referrerPolicy="no-referrer"
      onError={() => setFailed(true)} className="rounded-xl bg-white object-contain p-1 shadow" style={{ width: size, height: size }} />
  );
};

type Props = {
  meta: MarketplaceMeta; products: ShopProduct[]; config: MarketplaceConfig; look: ShopAppearance; isAdmin: boolean;
  onOpen: (p: ShopProduct) => void; onAdd: (p: ShopProduct) => void;
  onAddProduct: () => void; onRemoveProduct: (p: ShopProduct) => void; onSaveConfig: (c: MarketplaceConfig) => void;
};

/** Vitrine d'une marketplace : bannière aux couleurs de l'enseigne, contour, sélection de produits, achat chez le marchand. */
export const MarketplaceStorefront = ({ meta, products, config, look, isAdmin, onOpen, onAdd, onAddProduct, onRemoveProduct, onSaveConfig }: Props) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<MarketplaceConfig>(config);
  const fileRef = useRef<HTMLInputElement>(null);
  const storeUrl = config.url || `https://${meta.domain}`;
  const digital = meta.kind === "digital";

  const pickBanner = async (file?: File) => {
    if (!file) return;
    const dataUrl = await fileToDataUrl(file, 1800, 0.8);
    const url = (await uploadShopMedia(await (await fetch(dataUrl)).blob(), "jpg")) ?? dataUrl;
    setDraft(d => ({ ...d, banner: url }));
  };

  return (
    <section id={`mp-${meta.id}`} className="container mx-auto scroll-mt-32 px-3 py-4 sm:px-4 lg:px-8" data-testid={`storefront-${meta.id}`}>
      <div className="overflow-hidden rounded-2xl" style={{ border: `3px solid ${meta.color}`, boxShadow: `0 0 0 1px ${meta.color}33, 0 10px 30px -12px ${meta.color}88` }}>
        <header className="relative overflow-hidden text-white" style={{ background: meta.gradient }}>
          {config.banner && <img src={config.banner} alt="" className="absolute inset-0 h-full w-full object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-r from-black/55 to-transparent" />
          <div className="relative flex min-h-[220px] flex-wrap items-center gap-5 p-5 sm:min-h-[320px] sm:p-10">
            <MarketplaceLogo m={meta} size={104} />
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-3xl font-extrabold drop-shadow sm:text-5xl">{meta.label}</h3>
              <p className="text-sm text-white/90 drop-shadow">{config.tagline || meta.tagline}</p>
              <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-semibold">
                {digital && <Zap className="h-3 w-3" />}{digital ? "Clés & contenus numériques · livraison instantanée" : "Produits livrés par le marchand"}
              </p>
            </div>
            <a href={storeUrl} target="_blank" rel="noopener noreferrer sponsored" className="shop-rgb-button inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold">
              <span>Acheter sur {meta.label}</span><ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </header>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2 shop-pearl p-2">
            <Button size="sm" className="shop-rgb-button" onClick={onAddProduct}><Plus className="mr-1 h-4 w-4" />Ajouter un produit</Button>
            <Button size="sm" variant="outline" className="shop-rgb-button" onClick={() => { setDraft(config); setEditing(v => !v); }}><Pencil className="mr-1 h-4 w-4" />Personnaliser la vitrine</Button>
            <span className="text-xs text-neutral-700">Visible uniquement pour vous (administrateur)</span>
          </div>
        )}
        {isAdmin && editing && (
          <div className="grid gap-2 shop-pearl p-3 sm:grid-cols-2">
            <Input placeholder={`Lien d'affiliation de la boutique (${meta.domain})`} value={draft.url ?? ""} onChange={e => setDraft(d => ({ ...d, url: e.target.value || undefined }))} />
            <Input placeholder="Accroche de la vitrine" value={draft.tagline ?? ""} onChange={e => setDraft(d => ({ ...d, tagline: e.target.value || undefined }))} />
            <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
              <Button type="button" size="sm" variant="outline" className="shop-rgb-button" onClick={() => fileRef.current?.click()}><ImagePlus className="mr-1 h-4 w-4" />Image de bannière</Button>
              {draft.banner && <Button type="button" size="sm" variant="ghost" onClick={() => setDraft(d => ({ ...d, banner: undefined }))}>Retirer l'image</Button>}
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => { void pickBanner(e.target.files?.[0]); e.target.value = ""; }} />
              <Button type="button" size="sm" className="ml-auto" onClick={() => { onSaveConfig(draft); setEditing(false); }}>Enregistrer</Button>
            </div>
          </div>
        )}

        <div className="p-3 sm:p-4">
          {products.length ? (
            <div className={`grid gap-3 ${look.dense ? "grid-cols-3 sm:grid-cols-4 lg:grid-cols-6" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"}`}>
              {products.map(p => (
                <div key={p.id} className="relative">
                  <ProductCard p={p} look={look} onOpen={onOpen} onAdd={onAdd} />
                  {isAdmin && (
                    <button type="button" onClick={() => onRemoveProduct(p)} aria-label={`Retirer ${p.name}`} className="absolute bottom-12 right-2 rounded-full bg-destructive p-2 text-white shadow" data-no-glass><Trash2 className="h-4 w-4" /></button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="shop-pearl rounded-xl py-8 text-center text-sm text-neutral-800" data-testid={`storefront-empty-${meta.id}`}>
              Sélection {meta.label} bientôt disponible.{" "}
              <a className="underline" href={storeUrl} target="_blank" rel="noopener noreferrer sponsored">Parcourir la boutique {meta.label}</a>
            </p>
          )}
        </div>
      </div>
    </section>
  );
};
