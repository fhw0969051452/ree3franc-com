import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowLeft, ExternalLink, Package, Palette, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/PageShell";
import { ShopStudio } from "@/components/shop/ShopStudio";
import { useAuth } from "@/contexts/AuthContext";
import { loadManualProducts } from "@/data/generatedProducts";
import type { ShopProduct } from "@/data/shopProducts";
import { SHOP_STORE_EVENT } from "@/lib/shopStore";
import { syncShopFromRemote } from "@/lib/shopRemote";

export default function ShopAdmin() {
  const { user, loading } = useAuth();
  const [products, setProducts] = useState<ShopProduct[]>(() => loadManualProducts());

  useEffect(() => {
    const refresh = () => setProducts(loadManualProducts());
    void syncShopFromRemote().then(refresh);
    window.addEventListener(SHOP_STORE_EVENT, refresh);
    return () => window.removeEventListener(SHOP_STORE_EVENT, refresh);
  }, []);

  if (loading) return <PageShell><div className="mx-auto max-w-5xl px-4 py-32 text-center text-muted-foreground">Chargement de votre accès…</div></PageShell>;
  if (!user || user.role !== "admin") return <Navigate to="/login" replace />;

  const productCount = products.length;
  const marketplaceCount = products.filter(product => product.marketplace && product.marketplace !== "own").length;

  return (
    <PageShell>
      <main className="mx-auto w-full max-w-7xl space-y-6 px-3 py-8 sm:px-6 lg:px-8" data-testid="shop-admin-page">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-primary">Espace administrateur</p>
            <h1 className="mt-1 font-display text-3xl font-black sm:text-4xl">Gestion du magasin</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Un seul panneau pour les produits, imports, vitrines partenaires, visuels, design et commandes.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline"><Link to="/magasin"><ArrowLeft className="mr-2 h-4 w-4" />Retour au magasin</Link></Button>
            <Button asChild variant="outline"><Link to="/magasin" target="_blank" rel="noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Voir la vitrine</Link></Button>
          </div>
        </header>

        <section className="grid gap-3 sm:grid-cols-3" aria-label="Résumé du magasin">
          <div className="site-glass-card flex items-center gap-3 rounded-xl border border-white/20 bg-background/60 p-4">
            <Package className="h-5 w-5 text-primary" /><div><p className="text-xs text-muted-foreground">Produits enregistrés</p><p className="text-xl font-bold">{productCount}</p></div>
          </div>
          <div className="site-glass-card flex items-center gap-3 rounded-xl border border-white/20 bg-background/60 p-4">
            <ShoppingBag className="h-5 w-5 text-primary" /><div><p className="text-xs text-muted-foreground">Produits marketplace</p><p className="text-xl font-bold">{marketplaceCount}</p></div>
          </div>
          <div className="site-glass-card flex items-center gap-3 rounded-xl border border-white/20 bg-background/60 p-4">
            <Palette className="h-5 w-5 text-primary" /><div><p className="text-xs text-muted-foreground">État</p><p className="text-sm font-bold">Synchronisation boutique en ligne</p></div>
          </div>
        </section>

        <ShopStudio
          open
          onOpenChange={() => {}}
          embedded
          catalog={products}
          onProductsChanged={() => setProducts(loadManualProducts())}
        />
      </main>
    </PageShell>
  );
}
