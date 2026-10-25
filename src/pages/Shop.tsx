import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { buildYouTubeEmbedUrl } from "@/lib/youtubeEmbed";
import { Helmet } from "react-helmet-async";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Product360Viewer } from "@/components/Product360Viewer";
import { ProductArtwork } from "@/components/ProductArtwork";
import { SHOP_CATEGORIES, type ShopProduct, type ShopCategory, categoryLabel } from "@/data/shopProducts";
import { loadManualProducts, saveManualProducts, loadHiddenIds, saveHiddenIds } from "@/data/generatedProducts";
import { ShopHeroBanner } from "@/components/ShopHeroBanner";
import { useCart } from "@/context/CartContext";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { PaymentReturnHandler } from "@/components/shop/PaymentReturnHandler";
import { AutoScrollRow } from "@/components/shop/AutoScrollRow";
import { MarketplaceLogos, PaymentLogos } from "@/components/shop/BrandMarks";
import { ShopBanners } from "@/components/shop/ShopBanners";
import { ShopStudio } from "@/components/shop/ShopStudio";
import { marketplacesOfKind, marketplaceMeta, type Marketplace } from "@/data/marketplaces";
import { syncShopFromRemote } from "@/lib/shopRemote";
import { CentralStorefront } from "@/components/shop/CentralStorefront";
import { MarketplaceStorefront, MarketplaceLogo } from "@/components/shop/MarketplaceStorefront";
import { remoteDeleteProduct, remoteSaveSetting } from "@/lib/shopRemote";
import { loadAppearance, loadMarketplaceConfigs, saveMarketplaceConfigs, SHOP_STORE_EVENT, type MarketplaceConfig } from "@/lib/shopStore";
import { ShieldCheck, Truck as TruckIcon, RotateCcw, Headphones, Settings2, Star, ShoppingCart, EyeOff, ExternalLink, Heart } from "lucide-react";
import { videos as VIDEO_LIST } from "@/data/videos";
import { wishlistApi, recentApi } from "@/components/shop/WidgetDock";
import "./ShopPage.css";

import { useGamification } from "@/contexts/GamificationContext";
import { getSiteOrigin } from "@/lib/siteOrigin";
import { useLocale } from "@/contexts/LocaleContext";
import { localizedCategoryLabel } from "@/lib/uiI18n";
const DEFAULT_SHOP_ORIGIN = getSiteOrigin();
const HIDDEN_SHOP_CATEGORIES = new Set<ShopCategory>(["poster", "apparel", "lovacoins"]);
const SOURCE_LABEL: Record<ShopProduct["source"], string> = {
  youtube: "YouTube drop",
  tiktok: "TikTok drop",
  both: "YouTube + TikTok",
};

const Shop = () => {
  const { locale, t } = useLocale();
  const { incrementEpic } = useGamification();
  const isAdmin = useIsAdmin();
  const { add, setOpen: openCart, count } = useCart();
  const [manual, setManual] = useState<ShopProduct[]>(() => loadManualProducts());
  const [studioOpen, setStudioOpen] = useState(false);
  const [look, setLook] = useState(() => loadAppearance());
  const [studioPreset, setStudioPreset] = useState<Marketplace | undefined>();
  const [configs, setConfigs] = useState(() => loadMarketplaceConfigs());
  const [gallery, setGallery] = useState(0);
  const [tab, setTab] = useState<string>("own");
  const [visible, setVisible] = useState(60);
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  useEffect(() => {
    const sync = () => { setLook(loadAppearance()); setManual(loadManualProducts()); setConfigs(loadMarketplaceConfigs()); };
    void syncShopFromRemote();
    window.addEventListener(SHOP_STORE_EVENT, sync);
    return () => window.removeEventListener(SHOP_STORE_EVENT, sync);
  }, []);
  const [hidden, setHidden] = useState<string[]>(() => loadHiddenIds());
  const [filter, setFilter] = useState<ShopCategory | "all">("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"asc" | "desc">("asc");
  const [active, setActive] = useState<ShopProduct | null>(null);
  const [wl, setWl] = useState<string[]>(() => wishlistApi.get());
  useEffect(() => {
    const h = () => setWl(wishlistApi.get());
    window.addEventListener("shop:wishlist-changed", h);
    return () => window.removeEventListener("shop:wishlist-changed", h);
  }, []);
  const openProduct = (p: ShopProduct) => { 
    setGallery(0);

    recentApi.push(p.id); 
    setActive(p); 
    incrementEpic("shop_explore", 1);
  };

  const products = useMemo(() => {
    const hset = new Set(hidden);
    return [...manual].filter(
      (p) => !hset.has(p.id) && !HIDDEN_SHOP_CATEGORIES.has(p.category),
    );
  }, [manual, hidden]);

  // ensure uniqueness by id (safety)
  const uniqueProducts = useMemo(() => {
    const seen = new Set<string>();
    return products.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = uniqueProducts;
    if (filter !== "all") list = list.filter((p) => p.category === filter);
    if (q) list = list.filter((p) => p.name.toLowerCase().includes(q) || p.tag.toLowerCase().includes(q));
    if (sort === "asc") list = [...list].sort((a, b) => a.price - b.price);
    else list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [uniqueProducts, filter, query, sort]);

  const bestSellers = useMemo(
    () => [...uniqueProducts].sort((a, b) => (b.sold ?? 0) - (a.sold ?? 0)).slice(0, 16),
    [uniqueProducts]
  );
  const promos = useMemo(() => uniqueProducts.filter((p) => p.compareAt && p.compareAt > p.price)
    .sort((a, b) => (1 - b.price / b.compareAt!) - (1 - a.price / a.compareAt!)).slice(0, 24), [uniqueProducts]);
  const fresh = useMemo(() => [...manual, ...uniqueProducts.filter((p) => !manual.includes(p))].slice(0, 24), [manual, uniqueProducts]);
  const heroProducts = useMemo(() => bestSellers.slice(0, 5), [bestSellers]);
  const heroVideoIds = useMemo(() => VIDEO_LIST.slice(0, 4).map((v) => v.id), []);

  const openStudioFor = (m?: Marketplace) => { setStudioPreset(m); setStudioOpen(true); };
  const removeProduct = (p: ShopProduct) => {
    if (!window.confirm(`Retirer « ${p.name} » de la boutique ?`)) return;
    saveManualProducts(loadManualProducts().filter((x) => x.id !== p.id));
    setManual(loadManualProducts());
    void remoteDeleteProduct(p.id);
  };
  const saveConfig = (id: string, c: MarketplaceConfig) => {
    const next = { ...configs, [id]: c };
    setConfigs(next);
    saveMarketplaceConfigs(next);
    void remoteSaveSetting("marketplaces", next);
  };
  const hide = (id: string) => {
    const next = Array.from(new Set([...hidden, id]));
    setHidden(next);
    saveHiddenIds(next);
  };

  const shopStructuredData = useMemo(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : DEFAULT_SHOP_ORIGIN;
    const fallbackImage = `${origin}/lovanet-og.svg`;
    const shopImage = fallbackImage;
    const shippingDestination = {
      "@type": "DefinedRegion",
      addressCountry: "FR",
    };
    const merchantReturnPolicy = {
      "@type": "MerchantReturnPolicy",
      applicableCountry: "FR",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 14,
      returnMethod: "https://schema.org/ReturnByMail",
      returnFees: "https://schema.org/FreeReturn",
      refundType: "https://schema.org/FullRefund",
      inStoreReturnsOffered: false,
    };

    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          name: "Magasin Central 20158",
          url: `${origin}/magasin`,
          image: shopImage,
          description: "Magasin Central 20158 avec produits anime, manga et culture pop japonaise.",
          mainEntity: {
            "@id": `${origin}/magasin#item-list`,
          },
        },
        {
          "@type": "ItemList",
          "@id": `${origin}/magasin#item-list`,
          name: "Magasin Central 20158",
          numberOfItems: uniqueProducts.length,
          itemListElement: uniqueProducts.slice(0, 200).map((p, i) => {
            const ratingValue = Number((p.rating ?? 4.7).toFixed(1));
            const reviewCount = p.reviews ?? Math.max(12, Math.round((p.sold ?? 100) / 4));
            const productImage = p.id.startsWith("am-") ? `${origin}/products/${p.id}.svg` : fallbackImage;
            const productUrl = `${origin}/magasin#${p.id}`;
            const brandName = "Central 20158";
            const mpn = `${p.id.toUpperCase()}-${String(p.category).toUpperCase()}`;
            const stockCount = p.stock ?? 25;
            const availability = stockCount > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";
            const shippingRate = p.type === "digital" ? "0.00" : p.price >= 79 ? "0.00" : "4.90";
            const handlingMin = p.type === "digital" ? 0 : 1;
            const handlingMax = p.type === "digital" ? 0 : 2;
            const transitMin = p.type === "digital" ? 0 : 2;
            const transitMax = p.type === "digital" ? 0 : 7;

            return {
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "Product",
                "@id": productUrl,
                sku: p.id,
                mpn,
                productID: p.id,
                name: p.name,
                description: p.description,
                category: categoryLabel(p.category),
                brand: { "@type": "Brand", name: brandName },
                image: [productImage, fallbackImage],
                url: productUrl,
                itemCondition: "https://schema.org/NewCondition",
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: `${ratingValue}`,
                  reviewCount: `${reviewCount}`,
                  ratingCount: `${reviewCount}`,
                  bestRating: "5",
                  worstRating: "1",
                },
                review: [
                  {
                    "@type": "Review",
                    name: `Avis client ${p.name}`,
                    reviewBody: p.description,
                    reviewRating: { "@type": "Rating", ratingValue: `${ratingValue}`, bestRating: "5", worstRating: "1" },
                    author: { "@type": "Organization", name: "Central 20158" },
                    datePublished: "2026-01-01",
                  },
                ],
                offers: {
                  "@type": "Offer",
                  priceCurrency: "EUR",
                  price: p.price.toFixed(2),
                  availability,
                  inventoryLevel: {
                    "@type": "QuantitativeValue",
                    value: stockCount,
                  },
                  url: productUrl,
                  seller: { "@type": "Organization", name: "Central 20158" },
                  itemCondition: "https://schema.org/NewCondition",
                  shippingDetails: {
                    "@type": "OfferShippingDetails",
                    shippingDestination,
                    deliveryTime: {
                      "@type": "ShippingDeliveryTime",
                      handlingTime: {
                        "@type": "QuantitativeValue",
                        minValue: handlingMin,
                        maxValue: handlingMax,
                        unitCode: "DAY",
                      },
                      transitTime: {
                        "@type": "QuantitativeValue",
                        minValue: transitMin,
                        maxValue: transitMax,
                        unitCode: "DAY",
                      },
                    },
                    shippingRate: {
                      "@type": "MonetaryAmount",
                      value: shippingRate,
                      currency: "EUR",
                    },
                  },
                  hasMerchantReturnPolicy: merchantReturnPolicy,
                },
              },
            };
          }),
        },
      ],
    };
  }, [uniqueProducts]);

  const addToCart = (p: ShopProduct) => {
    add({ id: p.id, name: p.name, price: p.price, category: localizedCategoryLabel(p.category, locale), image: p.images?.[0], marketplace: p.marketplace, affiliateUrl: p.affiliateUrl });
    incrementEpic("shop_add_cart", 1);
    openCart(true);
  };

  return (
    <PageShell>
      <Helmet>
        <title>{t("shop")} | Central20158 — ree-3</title>
        <script type="application/ld+json">{JSON.stringify(shopStructuredData)}</script>
        <link rel="stylesheet" href="/repertoire-theme.css" />
      </Helmet>
      <div className="directory-page relative isolate min-h-screen" style={{ backgroundColor: look.bgColor }} data-testid="shop-page-bg">
        {look.bgVideo && <video src={look.bgVideo} autoPlay muted loop playsInline className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover" />}
        {look.bgImage && !look.bgVideo && <img src={look.bgImage} alt="" className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover" />}
        <div className="shop-frame-clear shop-login-glass-shell mx-auto w-full overflow-hidden border border-white/50 sm:my-4 sm:rounded-[2rem]" style={{ maxWidth: look.frameWidth }} data-testid="shop-frame">
      {/* HERO BANNER auto-slide (image + vidéo) */}
      {look.showHero && <ShopHeroBanner
        products={heroProducts}
        videoIds={heroVideoIds}
        onOpen={openProduct}
        onOpenCart={() => openCart(true)}
        cartCount={count}
      />}

      {/* SUB-NAV — site dans le site */}
      <nav className="shop-rgb-zone shop-login-glass sticky top-12 z-30 border-y border-border bg-transparent backdrop-blur-xl">
        <div className="container mx-auto px-3 sm:px-4 lg:px-8 flex items-center gap-1 overflow-x-auto no-scrollbar py-2 text-xs">
          <div className="ml-auto flex items-center gap-2 shrink-0">
             <span className="shop-rgb-text hidden sm:inline font-semibold">{filtered.length.toLocaleString(locale)} {t("products").toLowerCase()}</span>
            <span className="shop-rgb-text hidden md:inline">·</span>
            <span className="shop-rgb-text inline-flex items-center gap-1 font-semibold"><Heart className="w-3.5 h-3.5" /> {wl.length}</span>
          </div>
        </div>
      </nav>

      <PaymentReturnHandler />
      {look.showCampaignBanner && <ShopBanners />}

      {look.showTrust && <section className="container mx-auto grid grid-cols-2 gap-2 px-3 pt-4 text-xs sm:px-4 md:grid-cols-4 lg:px-8" data-testid="shop-trust">
        {[[TruckIcon, "Achat chez le marchand", "Lien d'affiliation sécurisé"], [ShieldCheck, "Paiement sécurisé", "Sur le site de l'enseigne"], [RotateCcw, "Garanties du marchand", "Retours selon l'enseigne"], [Headphones, "Support client", "Réponse sous 24 h"]].map(([Icon, title, sub]) => {
          const I = Icon as typeof TruckIcon;
          return <div key={title as string} className="shop-login-glass flex items-center gap-2 rounded-xl p-3"><I className="h-6 w-6 shrink-0 text-primary" /><div><p className="font-bold">{title as string}</p><p className="text-muted-foreground">{sub as string}</p></div></div>;
        })}
      </section>}

      <section className="shop-rgb-zone container mx-auto px-3 pt-4 sm:px-4 lg:px-8">
        <div className="shop-login-glass flex flex-wrap items-center gap-2 p-2 sm:gap-3 sm:p-3">
          <div className="relative min-w-[180px] max-w-lg flex-1 sm:min-w-[220px]">
            <Input className="shop-rgb-search h-10 pl-4 text-sm sm:h-11" placeholder={t("search")} value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="shop-rgb-button h-10 rounded-md border px-2 text-xs sm:h-11 sm:px-3 sm:text-sm">
            <option value="asc">{t("priceAsc")}</option>
            <option value="desc">{t("priceDesc")}</option>
          </select>
          {isAdmin && <>
            <Button asChild size="sm" variant="outline" className="rounded-full"><Link to="/admin/magasin"><Settings2 className="mr-1 h-4 w-4" />Administration magasin</Link></Button>
            <Button size="sm" variant="outline" className="rounded-full" onClick={() => openStudioFor()}>Studio rapide</Button>
          </>}
        </div>
      </section>

      {/* Sélecteur de vitrines : Central 20158 puis les marketplaces */}
      <div className="space-y-2 px-3 pt-4 sm:px-5" data-testid="shop-tabs">
        {([["own", "Boutique principale"], ["physical", "Marketplaces — Produits"], ["digital", "Marketplaces — Contenu numérique"]] as const).map(([kind, title]) => (
          <div key={kind} className="flex flex-wrap items-center gap-2">
            <span className="w-full shop-pearl-text text-[11px] uppercase tracking-wide sm:w-auto sm:min-w-[210px]">{title}</span>
            {kind === "own" ? (
              <button type="button" onClick={() => setTab("own")} className={`shop-rgb-button inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${tab === "own" ? "shop-pearl-active" : ""}`}><span>Central 20158</span></button>
            ) : marketplacesOfKind(kind).map((m) => (
              <button key={m.id} type="button" onClick={() => setTab(m.id)} className={`shop-rgb-button inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-xs font-bold ${tab === m.id ? "shop-pearl-active" : ""}`}>
                <MarketplaceLogo m={m} size={24} /><span>{m.label}</span>
              </button>
            ))}
          </div>
        ))}
      </div>

      {tab === "own" ? (
        <CentralStorefront products={filtered.filter((p) => !p.marketplace || p.marketplace === "own")} look={look} isAdmin={isAdmin}
          onOpen={openProduct} onAdd={addToCart} onAddProduct={() => openStudioFor("own")} onOpenStudio={() => openStudioFor()} onRemoveProduct={removeProduct} />
      ) : (
        <MarketplaceStorefront key={tab} meta={marketplaceMeta(tab as Marketplace)} config={configs[tab] ?? {}} look={look} isAdmin={isAdmin}
          products={filtered.filter((p) => p.marketplace === tab)} onOpen={openProduct} onAdd={addToCart}
          onAddProduct={() => openStudioFor(tab as Marketplace)} onRemoveProduct={removeProduct} onSaveConfig={(c) => saveConfig(tab, c)} />
      )}

      {isAdmin && (
        <ShopStudio open={studioOpen} onOpenChange={setStudioOpen} presetMarketplace={studioPreset} catalog={uniqueProducts} onProductsChanged={() => setManual(loadManualProducts())} />
      )}

      <footer className="container mx-auto space-y-3 px-3 py-8 sm:px-4 lg:px-8" data-testid="shop-footer">
        <h2 className="font-display text-lg font-bold">Paiements acceptés chez nos enseignes</h2>
        <PaymentLogos />
        <p className="text-xs text-muted-foreground">Les achats sont finalisés sur le site de chaque marchand. Nous pouvons percevoir une commission d'affiliation, sans surcoût pour vous. Les marques citées appartiennent à leurs propriétaires respectifs.</p>
      </footer>
        </div>
      </div>

      {/* DETAIL */}
      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="max-w-4xl">
          {active && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">{active.name}</DialogTitle>
                <DialogDescription className="flex flex-wrap gap-2 items-center pt-1">
                   <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/15 text-primary">{localizedCategoryLabel(active.category, locale)}</span>
                  <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary text-foreground/80">{active.marketplace && active.marketplace !== "own" ? marketplaceMeta(active.marketplace).label : SOURCE_LABEL[active.source]}</span>
                  {active.type === "digital" && (
                     <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/20 text-primary border border-primary/40">{t("digital")}</span>
                  )}
                </DialogDescription>
              </DialogHeader>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  {active.images?.length ? (
                    <div className="space-y-2">
                      <img src={active.images[Math.min(gallery, active.images.length - 1)]} alt={active.name} className="aspect-square w-full rounded-xl border border-border object-cover" />
                      {active.images.length > 1 && (
                        <div className="flex gap-2 overflow-x-auto">
                          {active.images.map((src, i) => (
                            <button key={i} type="button" onClick={() => setGallery(i)} aria-label={`Photo ${i + 1}`} className={`h-14 w-14 shrink-0 overflow-hidden rounded-md border-2 ${i === gallery ? "border-primary" : "border-transparent"}`} data-no-glass>
                              <img src={src} alt="" className="h-full w-full object-cover" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <Product360Viewer>
                      <ProductArtwork seed={active.id} category={active.category} label={active.name} />
                    </Product360Viewer>
                  )}
                  {active.videoUrl && <video src={active.videoUrl} controls playsInline className="aspect-video w-full rounded-xl border border-border" />}
                  {active.video && (
                    <div className="aspect-video rounded-xl overflow-hidden border border-border">
                      <iframe
                        src={buildYouTubeEmbedUrl(active.video, { autoplay: true, muted: false, controls: true, playsInline: true, nocookie: false })}
                        title={active.name}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope"
                        className="w-full h-full"
                      />
                    </div>
                  )}
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2 text-sm">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-semibold">{active.rating ?? 4.7}</span>
                     <span className="text-muted-foreground">· {(active.reviews ?? 24).toLocaleString(locale)} {t("reviews")} · {(active.sold ?? 100).toLocaleString(locale)} {t("sold")}</span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-3">
                    <span className="font-display text-3xl font-extrabold gradient-text">{active.price} {active.currency === 'LC' ? 'LC' : '€'}</span>
                    {active.compareAt && active.compareAt > active.price && (
                      <>
                        <span className="text-muted-foreground line-through">{active.compareAt} {active.currency === 'LC' ? 'LC' : '€'}</span>
                        <span className="text-xs uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/20 text-primary border border-primary/40">
                          -{Math.round((1 - active.price / active.compareAt) * 100)}%
                        </span>
                      </>
                    )}
                  </div>
                  <Tabs defaultValue="desc" className="mt-4">
                    <TabsList className="w-full grid grid-cols-3">
                       <TabsTrigger value="desc">{t("description")}</TabsTrigger>
                       <TabsTrigger value="specs">{t("specs")}</TabsTrigger>
                       <TabsTrigger value="ship">{t("shipping")}</TabsTrigger>
                    </TabsList>
                    <TabsContent value="desc" className="mt-3">
                      <p className="text-sm text-muted-foreground leading-relaxed">{active.description}</p>
                      {active.bullets && (
                        <ul className="mt-3 text-sm space-y-1 list-disc pl-5 text-muted-foreground">
                          {active.bullets.map((b, i) => <li key={i}>{b}</li>)}
                        </ul>
                      )}
                    </TabsContent>
                    <TabsContent value="specs" className="mt-3">
                      <dl className="text-sm grid grid-cols-[max-content,1fr] gap-x-4 gap-y-1">
                         {Object.entries(active.specs ?? { [t("reference")]: active.id, [t("brand")]: "Central 20158", [t("category")]: localizedCategoryLabel(active.category, locale), [t("tag")]: active.tag }).map(([k, v]) => (
                          <div key={k} className="contents">
                            <dt className="text-muted-foreground">{k}</dt>
                            <dd>{v}</dd>
                          </div>
                        ))}
                      </dl>
                    </TabsContent>
                    <TabsContent value="ship" className="mt-3 text-sm text-muted-foreground space-y-2">
                       <p><strong className="text-foreground">{t("dispatch")} :</strong> {active.shippingDays ?? "3–7j"}</p>
                       <p><strong className="text-foreground">{t("returns")} :</strong> 14 jours</p>
                       <p><strong className="text-foreground">{t("stock")} :</strong> {active.stock ?? 99} {t("available")}</p>
                    </TabsContent>
                  </Tabs>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {active.affiliateUrl && active.marketplace !== "own" ? (
                      <a href={active.affiliateUrl} target="_blank" rel="noopener noreferrer sponsored" className="inline-flex flex-1 items-center justify-center rounded-full px-4 py-2 text-sm font-bold text-white" style={{ background: marketplaceMeta(active.marketplace).color }}>
                         <ExternalLink className="w-4 h-4 mr-2" /> Acheter sur {marketplaceMeta(active.marketplace).label}
                      </a>
                    ) : (
                      <Button className="rounded-full flex-1" onClick={() => { addToCart(active); setActive(null); }}>
                         <ShoppingCart className="w-4 h-4 mr-2" /> {t("addCart")}
                      </Button>
                    )}
                    {isAdmin && (
                      <Button variant="outline" className="rounded-full" onClick={() => { hide(active.id); setActive(null); }}>
                         <EyeOff className="w-4 h-4 mr-2" /> {t("hide")}
                      </Button>
                    )}
                  </div>
                  <p className="mt-3 text-[10px] uppercase tracking-wider text-muted-foreground">
                    Réf. {active.id} · {active.tag} · Expédition {active.shippingDays ?? "3–7j"}
                  </p>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </PageShell>
  );
};

export default Shop;
