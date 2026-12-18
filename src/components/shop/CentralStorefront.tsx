import { useMemo, useState } from "react";
import { Plus, Settings2, Sparkles, Flame, Trophy, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ShopProduct } from "@/data/shopProducts";
import type { ShopAppearance } from "@/lib/shopStore";
import { useLocale } from "@/contexts/LocaleContext";
import { localizedCategoryLabel } from "@/lib/uiI18n";
import { AutoScrollRow } from "./AutoScrollRow";
import { ProductGrid } from "./ProductGrid";

type Props = {
  products: ShopProduct[]; look: ShopAppearance; isAdmin: boolean;
  onOpen: (p: ShopProduct) => void; onAdd: (p: ShopProduct) => void;
  onAddProduct: () => void; onOpenStudio: () => void; onRemoveProduct: (p: ShopProduct) => void;
};

const Heading = ({ icon: I, title, sub }: { icon: typeof Flame; title: string; sub?: string }) => (
  <div className="shop-pearl mb-2 flex items-end justify-between gap-2 rounded-full px-4 py-1.5">
    <h3 className="flex items-center gap-2 text-lg sm:text-xl"><I className="h-5 w-5" /><span className="shop-pearl-text">{title}</span></h3>
    {sub && <span className="text-xs text-neutral-700">{sub}</span>}
  </div>
);

/** Vitrine principale « Boutique Central 20158 » : rangées défilantes, espaces par rayon, catalogue complet. */
export const CentralStorefront = ({ products, look, isAdmin, onOpen, onAdd, onAddProduct, onOpenStudio, onRemoveProduct }: Props) => {
  const { locale } = useLocale();
  const [visible, setVisible] = useState(24);
  const [cat, setCat] = useState<string>("all");

  const fresh = useMemo(() => products.slice(0, 24), [products]);
  const promos = useMemo(() => products.filter(p => p.compareAt && p.compareAt > p.price).slice(0, 24), [products]);
  const best = useMemo(() => [...products].sort((a, b) => (b.sold ?? 0) - (a.sold ?? 0)).filter(p => (p.sold ?? 0) > 0).slice(0, 24), [products]);
  const cats = useMemo(() => Array.from(new Set(products.map(p => p.category))), [products]);
  const shown = cat === "all" ? products : products.filter(p => p.category === cat);

  return (
    <section id="own" className="space-y-6 px-3 py-4 sm:px-5" data-testid="storefront-own" style={{ ["--shop-accent" as string]: look.accent }}>
      <header className="central-store-hero relative flex min-h-[180px] flex-wrap items-center gap-5 overflow-hidden rounded-2xl p-5 text-white sm:min-h-[240px] sm:p-8">
        <img src="/central-app-512-v43.png" alt="Logo Central 20158" width={112} height={112} className="central-store-logo h-20 w-20 rounded-[22.5%] border-[5px] border-white/90 sm:h-28 sm:w-28" />
        <div className="min-w-0 flex-1">
          <h2 className="central-store-title font-display text-3xl font-black tracking-wide sm:text-5xl">{look.storeTitle}</h2>
          <p className="central-store-subtitle mt-1 text-sm font-bold sm:text-base">{look.storeSubtitle}</p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <Button size="sm" className="shop-rgb-button" onClick={onAddProduct}><Plus className="mr-1 h-4 w-4" />Ajouter un produit</Button>
            <Button size="sm" variant="outline" className="shop-rgb-button" onClick={onOpenStudio}><Settings2 className="mr-1 h-4 w-4" />Studio</Button>
          </div>
        )}
      </header>

      {products.length === 0 ? (
        <p className="shop-pearl rounded-xl p-8 text-center text-sm text-neutral-800">
          La vitrine Central 20158 est prête. {isAdmin ? "Ajoutez vos premiers produits avec photos, vidéo et description." : "Nos produits arrivent bientôt."}
        </p>
      ) : (
        <>
          {cats.length > 1 && (
            <nav className="no-scrollbar flex gap-2 overflow-x-auto" aria-label="Rayons">
              {["all", ...cats].map(c => (
                <button key={c} type="button" onClick={() => { setCat(c); setVisible(24); }} 
                  className={`shop-rgb-button shrink-0 rounded-full px-3 py-1 text-xs font-bold ${cat === c ? "shop-pearl-active" : ""}`}>
                  <span>{c === "all" ? "Tout" : localizedCategoryLabel(c as ShopProduct["category"], locale)}</span>
                </button>
              ))}
            </nav>
          )}
          {cat === "all" && fresh.length > 0 && <div><Heading icon={Sparkles} title="Nouveautés" /><AutoScrollRow products={fresh} look={look} onOpen={onOpen} onAdd={onAdd} /></div>}
          {cat === "all" && promos.length > 0 && <div><Heading icon={Flame} title="Promotions" sub="Prix barrés" /><AutoScrollRow products={promos} look={look} onOpen={onOpen} onAdd={onAdd} speed={0.35} /></div>}
          {cat === "all" && best.length > 0 && <div><Heading icon={Trophy} title="Meilleures ventes" /><AutoScrollRow products={best} look={look} onOpen={onOpen} onAdd={onAdd} speed={0.3} /></div>}
          <div>
            <Heading icon={Sparkles} title={cat === "all" ? "Tout le catalogue" : localizedCategoryLabel(cat as ShopProduct["category"], locale)} sub={`${shown.length} produit${shown.length > 1 ? "s" : ""}`} />
            <ProductGrid products={shown.slice(0, visible)} look={look} onOpen={onOpen} onAdd={onAdd} />
            {shown.length > visible && <div className="mt-4 text-center"><Button variant="outline" className="shop-rgb-button" onClick={() => setVisible(v => v + 24)}>Voir plus</Button></div>}
          </div>
          {isAdmin && (
            <details className="text-xs"><summary className="cursor-pointer font-semibold"><Trash2 className="mr-1 inline h-3 w-3" />Retirer un produit</summary>
              <ul className="mt-2 space-y-1">{products.map(p => <li key={p.id} className="flex items-center justify-between gap-2"><span className="truncate">{p.name}</span><Button size="sm" variant="ghost" onClick={() => onRemoveProduct(p)}>Retirer</Button></li>)}</ul>
            </details>
          )}
        </>
      )}
    </section>
  );
};
