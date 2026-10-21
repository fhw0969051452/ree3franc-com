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
  <div className="mb-2 flex items-end justify-between gap-2 border-b-2 pb-1" style={{ borderColor: "var(--shop-accent)" }}>
    <h3 className="flex items-center gap-2 font-display text-lg font-extrabold sm:text-xl"><I className="h-5 w-5" style={{ color: "var(--shop-accent)" }} />{title}</h3>
    {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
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
      <header className="flex flex-wrap items-center gap-3 rounded-xl border-2 p-3" style={{ borderColor: look.accent }}>
        <span className="grid h-12 w-12 place-items-center rounded-xl text-xl font-black text-white" style={{ background: look.accent }}>C</span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl font-extrabold sm:text-2xl">Boutique Central 20158</h2>
          <p className="text-xs text-muted-foreground">Notre boutique officielle · paiement sécurisé par carte, PayPal, virement</p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <Button size="sm" onClick={onAddProduct}><Plus className="mr-1 h-4 w-4" />Ajouter un produit</Button>
            <Button size="sm" variant="outline" onClick={onOpenStudio}><Settings2 className="mr-1 h-4 w-4" />Studio</Button>
          </div>
        )}
      </header>

      {products.length === 0 ? (
        <p className="rounded-xl border-2 border-dashed p-8 text-center text-sm text-muted-foreground">
          La vitrine Central 20158 est prête. {isAdmin ? "Ajoutez vos premiers produits avec photos, vidéo et description." : "Nos produits arrivent bientôt."}
        </p>
      ) : (
        <>
          {cats.length > 1 && (
            <nav className="no-scrollbar flex gap-2 overflow-x-auto" aria-label="Rayons">
              {["all", ...cats].map(c => (
                <button key={c} type="button" onClick={() => { setCat(c); setVisible(24); }} data-no-glass
                  className="shrink-0 rounded-full border-2 px-3 py-1 text-xs font-bold"
                  style={{ borderColor: look.accent, background: cat === c ? look.accent : "transparent", color: cat === c ? "#fff" : undefined }}>
                  {c === "all" ? "Tout" : localizedCategoryLabel(c as ShopProduct["category"], locale)}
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
            {shown.length > visible && <div className="mt-4 text-center"><Button variant="outline" onClick={() => setVisible(v => v + 24)}>Voir plus</Button></div>}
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
