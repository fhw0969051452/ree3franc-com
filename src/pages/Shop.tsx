import { useEffect, useMemo, useState } from "react";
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
import { ALL_PRODUCTS, loadManualProducts, loadHiddenIds, saveHiddenIds } from "@/data/generatedProducts";
import { ShopHeroBanner } from "@/components/ShopHeroBanner";
import { useCart } from "@/context/CartContext";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { PaymentReturnHandler } from "@/components/shop/PaymentReturnHandler";
import { AutoScrollRow } from "@/components/shop/AutoScrollRow";
import { MarketplaceLogos, PaymentLogos } from "@/components/shop/BrandMarks";
import { ShopBanners } from "@/components/shop/ShopBanners";
import { ShopStudio } from "@/components/shop/ShopStudio";
import { MARKETPLACES, marketplaceMeta, type Marketplace } from "@/data/marketplaces";
import { syncShopFromRemote } from "@/lib/shopRemote";
import { loadAppearance, SHOP_STORE_EVENT } from "@/lib/shopStore";
import { ShieldCheck, Truck as TruckIcon, RotateCcw, Headphones, Settings2, Star, ShoppingCart, EyeOff, ExternalLink, Heart } from "lucide-react";
import { videos as VIDEO_LIST } from "@/data/videos";
import { wishlistApi, recentApi } from "@/components/shop/WidgetDock";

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
  const [market, setMarket] = useState<Marketplace | "all">("all");
  const [gallery, setGallery] = useState(0);
  const [visible, setVisible] = useState(60);
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  useEffect(() => {
    const sync = () => { setLook(loadAppearance()); setManual(loadManualProducts()); };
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
    return [...manual, ...ALL_PRODUCTS].filter(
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
    if (market !== "all") list = list.filter((p) => (p.marketplace ?? "own") === market);
    if (q) list = list.filter((p) => p.name.toLowerCase().includes(q) || p.tag.toLowerCase().includes(q));
    if (sort === "asc") list = [...list].sort((a, b) => a.price - b.price);
    else list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [uniqueProducts, filter, market, query, sort]);

  const bestSellers = useMemo(
    () => [...uniqueProducts].sort((a, b) => (b.sold ?? 0) - (a.sold ?? 0)).slice(0, 16),
    [uniqueProducts]
  );
  const promos = useMemo(() => uniqueProducts.filter((p) => p.compareAt && p.compareAt > p.price)
    .sort((a, b) => (1 - b.price / b.compareAt!) - (1 - a.price / a.compareAt!)).slice(0, 24), [uniqueProducts]);
  const fresh = useMemo(() => [...manual, ...uniqueProducts.filter((p) => !manual.includes(p))].slice(0, 24), [manual, uniqueProducts]);
  const byMarket = useMemo(() => MARKETPLACES.filter((m) => m.id !== "own")
    .map((m) => ({ m, list: uniqueProducts.filter((p) => p.marketplace === m.id).slice(0, 24) })).filter((x) => x.list.length), [uniqueProducts]);
  const heroProducts = useMemo(() => bestSellers.slice(0, 5), [bestSellers]);
  const heroVideoIds = useMemo(() => VIDEO_LIST.slice(0, 4).map((v) => v.id), []);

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
      </Helmet>
      {/* HERO BANNER auto-slide (image + vidéo) */}
      <ShopHeroBanner
        products={heroProducts}
        videoIds={heroVideoIds}
        onOpen={openProduct}
        onOpenCart={() => openCart(true)}
        cartCount={count}
      />

      {/* SUB-NAV — site dans le site */}
      <nav className="shop-rgb-zone sticky top-12 z-30 border-y border-border bg-transparent backdrop-blur-xl">
        <div className="container mx-auto px-3 sm:px-4 lg:px-8 flex items-center gap-1 overflow-x-auto no-scrollbar py-2 text-xs">
          <div className="ml-auto flex items-center gap-2 shrink-0">
             <span className="shop-rgb-text hidden sm:inline font-semibold">{filtered.length.toLocaleString(locale)} {t("products").toLowerCase()}</span>
            <span className="shop-rgb-text hidden md:inline">·</span>
            <span className="shop-rgb-text inline-flex items-center gap-1 font-semibold"><Heart className="w-3.5 h-3.5" /> {wl.length}</span>
          </div>
        </div>
      </nav>

      {/* SEARCH BAR */}
      <section className="shop-rgb-zone container mx-auto px-3 sm:px-4 lg:px-8 pt-4 sm:pt-6">
        <div className="flex flex-wrap gap-2 sm:gap-3 items-center">
          <div className="relative flex-1 min-w-[180px] sm:min-w-[220px] max-w-lg">
             <Input className="shop-rgb-search pl-4 h-10 sm:h-11 text-sm" placeholder={t("search")} value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="shop-rgb-button rounded-md border px-2 sm:px-3 h-10 sm:h-11 text-xs sm:text-sm">
             <option value="asc">{t("priceAsc")}</option>
             <option value="desc">{t("priceDesc")}</option>
          </select>
        </div>
        <div className="mt-3 flex flex-wrap gap-2" data-testid="shop-filters">
          {[{ id: "all", label: "Toutes les marketplaces" }, ...MARKETPLACES].map((m) => (
            <button key={m.id} type="button" onClick={() => setMarket(m.id as Marketplace | "all")} aria-pressed={market === m.id}
              className={`rounded-full border px-3 py-1 text-xs ${market === m.id ? "bg-foreground text-background" : "bg-card/70"}`} data-no-glass>{m.label}</button>
          ))}
          {isAdmin && (
            <Button size="sm" variant="outline" className="ml-auto rounded-full" onClick={() => setStudioOpen(true)}><Settings2 className="mr-1 h-4 w-4" />Studio boutique</Button>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {[{ id: "all", label: "Tout" }, ...SHOP_CATEGORIES.filter((c) => !HIDDEN_SHOP_CATEGORIES.has(c.id))].map((c) => (
            <button key={c.id} type="button" onClick={() => setFilter(c.id as ShopCategory | "all")} aria-pressed={filter === c.id}
              className={`rounded-full border px-3 py-1 text-xs ${filter === c.id ? "bg-primary text-primary-foreground" : "bg-card/70"}`} data-no-glass>{c.id === "all" ? c.label : localizedCategoryLabel(c.id as ShopCategory, locale)}</button>
          ))}
        </div>
      </section>

      <PaymentReturnHandler />
      <ShopBanners />

      {/* BARRE DE CONFIANCE */}
      <section className="container mx-auto grid grid-cols-2 gap-2 px-3 pt-4 text-xs sm:px-4 md:grid-cols-4 lg:px-8" data-testid="shop-trust">
        {[[TruckIcon, "Livraison suivie", "Partout dans le monde"], [ShieldCheck, "Paiement sécurisé", "Carte, PayPal, Apple/Google Pay"], [RotateCcw, "Retours 14 jours", "Remboursement garanti"], [Headphones, "Support client", "Réponse sous 24 h"]].map(([Icon, title, sub]) => {
          const I = Icon as typeof TruckIcon;
          return <div key={title as string} className="flex items-center gap-2 rounded-xl border border-border bg-card/70 p-3"><I className="h-6 w-6 shrink-0 text-primary" /><div><p className="font-bold">{title as string}</p><p className="text-muted-foreground">{sub as string}</p></div></div>;
        })}
      </section>

      {/* NAVIGATION PAR SOUS-PAGES */}
      <nav className="container mx-auto sticky top-24 z-20 mt-4 flex gap-2 overflow-x-auto px-3 py-2 no-scrollbar sm:px-4 lg:px-8" aria-label="Rubriques de la boutique" data-testid="shop-sections-nav">
        {[["rayons", "Rayons"], ["best", "Meilleures ventes"], ["promos", "Promotions"], ["new", "Nouveautés"], ["marketplaces", "Marketplaces"], ["catalogue", "Catalogue complet"]].map(([id, label]) => (
          <button key={id} type="button" onClick={() => goTo(id)} className="shrink-0 rounded-full border bg-card/80 px-4 py-1.5 text-xs font-semibold backdrop-blur" data-no-glass>{label}</button>
        ))}
      </nav>

      <section id="rayons" className="container mx-auto scroll-mt-32 px-3 py-4 sm:px-4 lg:px-8">
        <h2 className="mb-3 font-display text-xl font-extrabold">Nos rayons</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {SHOP_CATEGORIES.filter((c) => !HIDDEN_SHOP_CATEGORIES.has(c.id)).map((c) => {
            const sample = uniqueProducts.find((p) => p.category === c.id);
            return (
              <button key={c.id} type="button" onClick={() => { setFilter(c.id); setVisible(60); goTo("catalogue"); }} className="group overflow-hidden rounded-xl border border-border bg-card/70 text-left" data-no-glass>
                <div className="aspect-[4/3] w-full overflow-hidden">
                  {sample?.images?.[0] ? <img src={sample.images[0]} alt="" loading="lazy" className="h-full w-full object-cover" /> : sample ? <ProductArtwork seed={sample.id} category={c.id} label={c.label} /> : null}
                </div>
                <p className="p-2 text-sm font-bold">{localizedCategoryLabel(c.id, locale)}</p>
              </button>
            );
          })}
        </div>
      </section>

      {[["best", "Meilleures ventes", bestSellers], ["promos", "Promotions du moment", promos], ["new", "Nouveautés", fresh]].map(([id, title, list]) => (
        (list as ShopProduct[]).length > 0 && (
          <section key={id as string} id={id as string} className="container mx-auto scroll-mt-32 px-3 py-5 sm:px-4 lg:px-8">
            <h2 className="mb-3 font-display text-xl font-extrabold">{title as string}</h2>
            <AutoScrollRow products={list as ShopProduct[]} look={look} onOpen={openProduct} onAdd={addToCart} />
          </section>
        )
      ))}

      <section id="marketplaces" className="container mx-auto scroll-mt-32 px-3 py-5 sm:px-4 lg:px-8">
        <h2 className="mb-1 font-display text-xl font-extrabold">Nos marketplaces affiliées</h2>
        <p className="mb-3 text-sm text-muted-foreground">Sélectionnez une enseigne pour filtrer le catalogue, ou visitez sa boutique.</p>
        <MarketplaceLogos active={market} onPick={(id) => { setMarket(id as Marketplace); setVisible(60); goTo("catalogue"); }} />
      </section>

      {byMarket.map(({ m, list }) => (
        <section key={m.id} className="container mx-auto px-3 py-4 sm:px-4 lg:px-8">
          <h3 className="mb-2 font-display text-lg font-bold" style={{ color: m.color }}>{m.label}</h3>
          <AutoScrollRow products={list} look={look} onOpen={openProduct} onAdd={addToCart} />
        </section>
      ))}

      <section id="catalogue" className="container mx-auto scroll-mt-32 px-3 py-5 sm:px-4 lg:px-8">
        <h2 className="mb-3 font-display text-xl font-extrabold">Catalogue complet <span className="text-sm font-normal text-muted-foreground">({filtered.length.toLocaleString(locale)})</span></h2>
        <ProductGrid products={filtered.slice(0, visible)} look={look} onOpen={openProduct} onAdd={addToCart} />
        {visible < filtered.length && (
          <div className="mt-4 text-center"><Button variant="outline" className="rounded-full" onClick={() => setVisible((v) => v + 60)}>Voir plus de produits</Button></div>
        )}
      </section>

      <footer className="container mx-auto space-y-3 px-3 py-8 sm:px-4 lg:px-8" data-testid="shop-footer">
        <h2 className="font-display text-lg font-bold">Paiements acceptés</h2>
        <PaymentLogos />
        <p className="text-xs text-muted-foreground">Paiements traités de façon sécurisée par Stripe et PayPal, cartes bancaires internationales acceptées. Les marques citées appartiennent à leurs propriétaires respectifs.</p>
      </footer>

      {isAdmin && (
        <ShopStudio open={studioOpen} onOpenChange={setStudioOpen} catalog={uniqueProducts} onProductsChanged={() => setManual(loadManualProducts())} />
      )}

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
                    <Button className="rounded-full flex-1" onClick={() => { addToCart(active); setActive(null); }}>
                       <ShoppingCart className="w-4 h-4 mr-2" /> {t("addCart")}
                    </Button>
                    {active.affiliateUrl && (
                      <a href={active.affiliateUrl} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-full border border-primary/60 text-primary px-4 py-2 text-sm hover:bg-primary/10">
                         <ExternalLink className="w-4 h-4 mr-2" /> {t("partner")}
                      </a>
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
