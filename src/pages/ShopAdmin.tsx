import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ExternalLink, Package, Palette, ShoppingBag, Store, LockKeyhole, CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/PageShell";
import { ShopStudio } from "@/components/shop/ShopStudio";
import { useAuth } from "@/contexts/AuthContext";
import { loadManualProducts, loadHiddenIds } from "@/data/generatedProducts";
import type { ShopProduct } from "@/data/shopProducts";
import { loadAppearance, loadBanners, SHOP_STORE_EVENT } from "@/lib/shopStore";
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

  if (loading) return (
    <PageShell>
      <main className="mx-auto max-w-5xl px-4 py-32 text-center text-muted-foreground" aria-live="polite">Vérification de votre accès administrateur…</main>
    </PageShell>
  );

  if (!user || user.role !== "admin") {
    return (
      <PageShell>
        <main className="mx-auto flex min-h-[70vh] w-full max-w-3xl items-center px-4 py-16" data-testid="shop-admin-access">
          <section className="site-glass-card w-full space-y-5 rounded-3xl border border-white/20 bg-background/75 p-6 text-center shadow-2xl backdrop-blur-xl sm:p-10">
            {!user ? <LockKeyhole className="mx-auto h-10 w-10 text-primary" /> : <CircleAlert className="mx-auto h-10 w-10 text-primary" />}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-primary">Administration magasin</p>
              <h1 className="font-display text-2xl font-black sm:text-3xl">{user ? "Accès administrateur non attribué" : "Connexion requise"}</h1>
              <p className="mx-auto max-w-xl text-sm text-muted-foreground">
                {user
                  ? `Le compte ${user.email} est connecté, mais son rôle administrateur n'est pas confirmé. Demandez l'attribution du rôle admin puis reconnectez-vous.`
                  : "Connectez-vous avec un compte administrateur pour gérer le catalogue, les visuels et les vitrines du magasin."}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {!user && <Button asChild><Link to="/login"><LockKeyhole className="mr-2 h-4 w-4" />Se connecter</Link></Button>}
              <Button asChild variant="outline"><Link to="/magasin"><ArrowLeft className="mr-2 h-4 w-4" />Retour au magasin</Link></Button>
            </div>
          </section>
        </main>
      </PageShell>
    );
  }

  const productCount = products.length;
  const marketplaceCount = products.filter(product => product.marketplace && product.marketplace !== "own").length;
  const hiddenCount = loadHiddenIds().length;
  const appearance = loadAppearance();
  const bannerCount = loadBanners().length;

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

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Résumé du magasin">
          <div className="site-glass-card flex items-center gap-3 rounded-xl border border-white/20 bg-background/60 p-4">
            <Package className="h-5 w-5 text-primary" /><div><p className="text-xs text-muted-foreground">Produits enregistrés</p><p className="text-xl font-bold">{productCount}</p></div>
          </div>
          <div className="site-glass-card flex items-center gap-3 rounded-xl border border-white/20 bg-background/60 p-4">
            <ShoppingBag className="h-5 w-5 text-primary" /><div><p className="text-xs text-muted-foreground">Produits marketplace</p><p className="text-xl font-bold">{marketplaceCount}</p></div>
          </div>
          <div className="site-glass-card flex items-center gap-3 rounded-xl border border-white/20 bg-background/60 p-4">
            <Palette className="h-5 w-5 text-primary" /><div><p className="text-xs text-muted-foreground">Bannières · articles masqués</p><p className="text-xl font-bold">{bannerCount} · {hiddenCount}</p></div>
          </div>
          <div className="site-glass-card flex items-center gap-3 rounded-xl border border-white/20 bg-background/60 p-4">
            <Store className="h-5 w-5 text-primary" /><div><p className="text-xs text-muted-foreground">Largeur de vitrine</p><p className="text-xl font-bold">{appearance.frameWidth}px</p></div>
          </div>
        </section>

        <section className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm" aria-label="État des intégrations">
          <h2 className="font-semibold">Intégrations multimarket</h2>
          <p className="mt-1 text-muted-foreground">
            Les vitrines et liens d’affiliation se configurent ci-dessous. Les connecteurs API directs vers des plateformes externes ne sont pas activés ; aucune clé secrète n’est collectée ou stockée dans ce panneau.
          </p>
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
