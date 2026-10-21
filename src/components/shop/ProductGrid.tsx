import { ExternalLink, Star, ShoppingCart, Truck, Zap } from "lucide-react";
import { ProductArtwork } from "@/components/ProductArtwork";
import { marketplaceMeta } from "@/data/marketplaces";
import type { ShopProduct } from "@/data/shopProducts";
import type { ShopAppearance } from "@/lib/shopStore";

const money = (p: ShopProduct, value: number) => `${value.toLocaleString("fr-FR", { minimumFractionDigits: value % 1 ? 2 : 0 })} ${p.currency === "LC" ? "LC" : "€"}`;


export const ProductCard = ({ p, look, onOpen, onAdd, className = "" }: {
  p: ShopProduct; look: ShopAppearance; onOpen: (p: ShopProduct) => void; onAdd: (p: ShopProduct) => void; className?: string;
}) => {
        const m = marketplaceMeta(p.marketplace);
        const external = !!p.affiliateUrl && p.marketplace !== "own";
        const discount = p.compareAt && p.compareAt > p.price ? Math.round((1 - p.price / p.compareAt) * 100) : 0;
        return (
          <article className={`group flex flex-col overflow-hidden border border-black/10 bg-white text-neutral-900 transition hover:shadow-xl ${className}`} style={{ borderRadius: look.cardRadius }} data-testid={`shop-card-${p.id}`}>
            <button type="button" onClick={() => onOpen(p)} className="relative block aspect-square w-full overflow-hidden bg-muted text-left" aria-label={p.name} data-no-glass>
              {p.images?.[0]
                ? <img src={p.images[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                : <ProductArtwork seed={p.id} category={p.category} label={p.name} />}
              {discount > 0 && <span className="absolute left-2 top-2 rounded px-1.5 py-0.5 text-xs font-bold text-white" style={{ background: look.accent }}>-{discount}%</span>}
              {p.marketplace && p.marketplace !== "own" && <span className="absolute right-2 top-2 rounded px-1.5 py-0.5 text-[10px] font-bold text-white" style={{ background: m.color }}>{m.label}</span>}
            </button>
            <div className="flex flex-1 flex-col gap-1 p-2.5">
              <button type="button" onClick={() => onOpen(p)} className="line-clamp-2 text-left text-sm leading-snug text-neutral-900" data-no-glass>{p.name}</button>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-extrabold" style={{ color: look.accent }}>{money(p, p.price)}</span>
                {discount > 0 && <span className="text-xs text-neutral-500 line-through">{money(p, p.compareAt!)}</span>}
              </div>
              <div className="flex items-center gap-1 text-xs text-neutral-500">
                <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />{(p.rating ?? 4.7).toFixed(1)}
                {p.sold ? <span>· {p.sold.toLocaleString("fr-FR")} vendus</span> : null}
              </div>
              <div className="mt-auto flex items-center justify-between pt-1">
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600">{p.type === "digital" ? <><Zap className="h-3.5 w-3.5" />Instantané</> : <><Truck className="h-3.5 w-3.5" />{p.shippingDays ?? "3–7 j"}</>}</span>
                {external ? (
                  <a href={p.affiliateUrl} target="_blank" rel="noopener noreferrer sponsored" aria-label={`Acheter ${p.name} sur ${m.label}`} className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-white" style={{ background: m.color }} data-no-glass>
                    Acheter<ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <button type="button" onClick={() => onAdd(p)} aria-label={`Ajouter ${p.name} au panier`} className="rounded-full p-2 text-white" style={{ background: look.accent }} data-no-glass>
                    <ShoppingCart className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </article>
        );
};

/** Grille de cartes produit façon AliExpress : image, prix barré, remise, note, ventes, livraison. */
export const ProductGrid = ({ products, look, onOpen, onAdd }: {
  products: ShopProduct[]; look: ShopAppearance; onOpen: (p: ShopProduct) => void; onAdd: (p: ShopProduct) => void;
}) => {
  if (!products.length) return <p className="py-16 text-center text-muted-foreground" data-testid="shop-empty">Aucun produit ne correspond à votre recherche.</p>;
  return (
    <div className={`grid gap-3 ${look.dense ? "grid-cols-3 sm:grid-cols-4 lg:grid-cols-6" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"}`} data-testid="shop-grid">
      {products.map(p => <ProductCard key={p.id} p={p} look={look} onOpen={onOpen} onAdd={onAdd} />)}
    </div>
  );
};
