import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { ArrowDown, ArrowLeft, ArrowUp, Eye, EyeOff, ExternalLink, Plus, Settings2, Trash2 } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProductCard } from "@/components/shop/ProductGrid";
import { MarketplaceLogo } from "@/components/shop/MarketplaceStorefront";
import { MARKETPLACES, marketplaceMeta } from "@/data/marketplaces";
import { loadManualProducts } from "@/data/generatedProducts";
import { loadAppearance, loadMarketplaceConfigs } from "@/lib/shopStore";
import { useCart } from "@/context/CartContext";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { addBlock, BLOCK_LABELS, defaultStoreLayout, loadStoreLayout, moveBlock, publishStoreLayout, type StoreBlockType, type StoreLayout } from "@/lib/storeLayout";
import type { ShopProduct } from "@/data/shopProducts";
import { cleanSearchMetadata, SITE_BRAND } from "@/lib/seoI18n";
import "./ShopPage.css";

/** Page personnelle d'une boutique, construite par blocs ordonnables. */
const StorePage = () => {
  const { storeId = "own" } = useParams();
  const known = storeId === "own" || MARKETPLACES.some(m => m.id === storeId);
  const meta = marketplaceMeta(storeId);
  const config = loadMarketplaceConfigs()[storeId] ?? {};
  const isAdmin = useIsAdmin();
  const { add } = useCart();
  const [layout, setLayout] = useState<StoreLayout>(() => defaultStoreLayout(storeId));
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState("");
  useEffect(() => { void loadStoreLayout(storeId).then(setLayout); }, [storeId]);

  const products = useMemo(() => loadManualProducts().filter(p => storeId === "own" ? !p.marketplace || p.marketplace === "own" : p.marketplace === storeId), [storeId]);
  const promos = products.filter(p => p.compareAt && p.compareAt > p.price);
  const look = { ...loadAppearance(), cardRadius: layout.look.radius, dense: layout.look.dense };
  const accent = layout.look.accent || meta.color;
  const storeUrl = config.url || `https://${meta.domain}`;
  const open = (p: ShopProduct) => { if (p.affiliateUrl) window.open(p.affiliateUrl, "_blank", "noopener,noreferrer"); };
  const addToCart = (p: ShopProduct) => add({ id: p.id, name: p.name, price: p.price, category: p.category, image: p.images?.[0], marketplace: p.marketplace, affiliateUrl: p.affiliateUrl });
  const patchBlock = (i: number, patch: Partial<StoreLayout["blocks"][number]>) => setLayout(l => ({ ...l, blocks: l.blocks.map((b, j) => j === i ? { ...b, ...patch } : b) }));

  const grid = (list: ShopProduct[], cols = 5) => list.length ? (
    <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${look.dense ? 130 : Math.max(140, 900 / cols)}px, 1fr))` }}>
      {list.map(p => <ProductCard key={p.id} p={p} look={look} onOpen={open} onAdd={addToCart} />)}
    </div>
  ) : <p className="py-6 text-center text-sm opacity-80">Sélection {meta.label} bientôt disponible.</p>;

  if (!known) return <PageShell><p className="p-10 text-center">Boutique introuvable. <Link className="underline" to="/magasin">Retour au Magasin</Link></p></PageShell>;

  return (
    <PageShell className="shop-pearl-page min-h-screen">
      <Helmet>
        <title>{cleanSearchMetadata(`${meta.label} — Magasin | ${SITE_BRAND}`)}</title>
        <meta name="description" content={cleanSearchMetadata(`Consultez les produits proposés par ${meta.label} sur ${SITE_BRAND}. Les prix, disponibilités et conditions sont ceux affichés par le vendeur.`)} />
        <link rel="canonical" href={`https://gtgwhte.com/magasin/${storeId}`} />
      </Helmet>
      <div className="shop-neon-scope mx-auto max-w-6xl space-y-4 px-3 py-4 sm:px-5" data-testid={`store-page-${storeId}`} style={{ ["--store-accent" as string]: accent }}>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/magasin" className="shop-login-glass inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold"><ArrowLeft className="h-4 w-4" />Magasin</Link>
          {isAdmin && <Button size="sm" variant="outline" className="ml-auto" onClick={() => setEditing(v => !v)}><Settings2 className="mr-1 h-4 w-4" />Interface de la boutique</Button>}
        </div>

        {isAdmin && editing && (
          <aside className="shop-login-glass space-y-3 rounded-2xl p-3" data-testid="store-editor">
            <p className="text-sm font-bold">Blocs de la page</p>
            {layout.blocks.map((b, i) => (
              <div key={b.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-white/30 p-2">
                <span className="min-w-[110px] text-xs font-bold">{BLOCK_LABELS[b.type]}</span>
                {b.type !== "hero" && b.type !== "trust" && <Input className="h-8 max-w-xs flex-1 text-xs" value={b.title ?? ""} placeholder="Titre" onChange={e => patchBlock(i, { title: e.target.value })} />}
                {b.type === "text" && <Input className="h-8 flex-1 text-xs" value={b.body ?? ""} placeholder="Texte" onChange={e => patchBlock(i, { body: e.target.value })} />}
                <div className="ml-auto flex gap-1">
                  <Button size="icon" variant="ghost" aria-label="Monter" onClick={() => setLayout(l => ({ ...l, blocks: moveBlock(l.blocks, i, -1) }))}><ArrowUp className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label="Descendre" onClick={() => setLayout(l => ({ ...l, blocks: moveBlock(l.blocks, i, 1) }))}><ArrowDown className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label={b.visible ? "Masquer" : "Afficher"} onClick={() => patchBlock(i, { visible: !b.visible })}>{b.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</Button>
                  <Button size="icon" variant="ghost" aria-label="Supprimer" onClick={() => setLayout(l => ({ ...l, blocks: l.blocks.filter((_, j) => j !== i) }))}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              {(Object.keys(BLOCK_LABELS) as StoreBlockType[]).map(t => <Button key={t} size="sm" variant="outline" onClick={() => setLayout(l => ({ ...l, blocks: addBlock(l.blocks, t) }))}><Plus className="mr-1 h-3 w-3" />{BLOCK_LABELS[t]}</Button>)}
            </div>
            <p className="text-sm font-bold">Apparence</p>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-2">Couleur <input type="color" value={accent} onChange={e => setLayout(l => ({ ...l, look: { ...l.look, accent: e.target.value } }))} /></label>
              <label className="flex items-center gap-2">Arrondi <input type="range" min={0} max={32} value={layout.look.radius} onChange={e => setLayout(l => ({ ...l, look: { ...l.look, radius: Number(e.target.value) } }))} /></label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={layout.look.dense} onChange={e => setLayout(l => ({ ...l, look: { ...l.look, dense: e.target.checked } }))} />Cartes compactes</label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={async () => setStatus(await publishStoreLayout(storeId, layout) ? "Publié pour tous les visiteurs." : "Échec de la publication.")}>Publier</Button>
              <Button size="sm" variant="ghost" onClick={() => setLayout(defaultStoreLayout(storeId))}>Revenir aux blocs par défaut</Button>
              <span className="text-xs" role="status">{status}</span>
            </div>
          </aside>
        )}

        {layout.blocks.filter(b => b.visible).map(b => {
          const frame = { borderRadius: layout.look.radius };
          switch (b.type) {
            case "hero": return (
              <header key={b.id} className="relative overflow-hidden text-white" style={{ ...frame, background: meta.gradient, border: `2px solid ${accent}` }}>
                {config.banner && <img src={config.banner} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                <div className="absolute inset-0 bg-gradient-to-r from-black/55 to-transparent" />
                <div className="relative flex min-h-[280px] flex-wrap items-center gap-6 p-6 sm:min-h-[420px] sm:p-12">
                  {storeId === "own" ? <img src="/central-app-512-v45.png" alt="Logo GTGWHTE" width={128} height={128} className="h-24 w-24 rounded-[10%] shadow-[0_8px_24px_rgba(255,255,255,0.18)] sm:h-32 sm:w-32" /> : <MarketplaceLogo m={meta} size={120} />}
                  <div><h1 className="font-display text-4xl font-extrabold drop-shadow sm:text-6xl">{meta.label}</h1><p className="text-sm drop-shadow">{config.tagline || meta.tagline}</p></div>
                </div>
              </header>);
            case "promos": return promos.length ? <section key={b.id} className="shop-login-glass space-y-3 p-3" style={frame}><h2 className="font-display text-lg font-bold">{b.title}</h2>{grid(promos, b.columns)}</section> : null;
            case "products": return <section key={b.id} className="shop-login-glass space-y-3 p-3" style={frame}><h2 className="font-display text-lg font-bold">{b.title}</h2>{grid(products, b.columns)}</section>;
            case "trust": return <section key={b.id} className="grid grid-cols-2 gap-2 text-xs md:grid-cols-4">{["Achat chez le marchand", "Paiement sécurisé", "Garanties du marchand", "Support client"].map(t => <div key={t} className="shop-login-glass p-3 font-bold" style={frame}>{t}</div>)}</section>;
            case "text": return <section key={b.id} className="shop-login-glass p-4" style={frame}><h2 className="font-display text-lg font-bold">{b.title}</h2>{b.body && <p className="mt-1 text-sm">{b.body}</p>}</section>;
            case "cta": return storeId === "own" ? null : <div key={b.id} className="text-center"><a href={storeUrl} target="_blank" rel="noopener noreferrer sponsored" className="shop-rgb-button inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold">{b.title || `Acheter sur ${meta.label}`}<ExternalLink className="h-4 w-4" /></a></div>;
          }
        })}
      </div>
    </PageShell>
  );
};
export default StorePage;
