import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AudioLines, ChevronLeft, ChevronRight, Play, ShoppingBag, ShoppingCart, Sparkles, VolumeX } from "lucide-react";
import { ProductArtwork } from "@/components/ProductArtwork";
import type { ShopProduct } from "@/data/shopProducts";
import { BANNER_VIDEO_SLIDES } from "@/data/shopBanners";
import { getUploadedBanners } from "@/lib/bannerStore";

type VideoSlideData = { src: string; poster?: string; title: string; subtitle: string; badge?: string };

type Slide =
  | { kind: "product"; product: ShopProduct }
  | ({ kind: "video" } & VideoSlideData);

export const ShopHeroBanner = ({
  products,
  onOpen,
  onOpenCart,
  cartCount,
}: {
  products: ShopProduct[];
  onOpen: (p: ShopProduct) => void;
  onOpenCart: () => void;
  cartCount: number;
}) => {
  const [uploaded, setUploaded] = useState<VideoSlideData[]>([]);
  const [index, setIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [inView, setInView] = useState(false);
  const [paused, setPaused] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let mounted = true;
    void getUploadedBanners().then(
      items => {
        if (mounted) setUploaded(items.map(item => ({
          src: item.url,
          title: item.title,
          subtitle: item.subtitle,
          badge: item.badge,
        })));
      },
      error => console.error("Impossible de charger les bannières vidéo du magasin.", error),
    );
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const element = sectionRef.current;
    if (!element || !("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: "120px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!inView && video && !video.paused) video.pause();
  }, [inView, index]);

  const slides = useMemo<Slide[]>(() => [
    ...products.slice(0, 3).map<Slide>(product => ({ kind: "product", product })),
    ...[...BANNER_VIDEO_SLIDES, ...uploaded].map<Slide>(video => ({ kind: "video", ...video })),
    ...products.slice(3, 5).map<Slide>(product => ({ kind: "product", product })),
  ], [products, uploaded]);

  useEffect(() => {
    setIndex(current => slides.length ? current % slides.length : 0);
  }, [slides.length]);

  useEffect(() => {
    if (!inView || paused || slides.length < 2) return;
    const timer = window.setInterval(() => setIndex(current => (current + 1) % slides.length), 6800);
    return () => window.clearInterval(timer);
  }, [inView, paused, slides.length]);

  const go = useCallback((step: number) => {
    setIndex(current => (current + step + slides.length) % slides.length);
  }, [slides.length]);

  if (!slides.length) return null;
  const current = slides[index] ?? slides[0];
  const product = current.kind === "product" ? current.product : undefined;

  return (
    <section
      ref={sectionRef}
      className="container mx-auto px-3 pt-4 sm:px-4 sm:pt-8 lg:px-8"
      data-testid="shop-hero-banner"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <header className="sr-only">
        <h1>Central 20158 — Boutique officielle</h1>
      </header>

      <div
        className="shop-hero-scene relative isolate min-h-[320px] overflow-hidden rounded-[1.5rem] sm:min-h-[370px] sm:rounded-[2rem]"
        data-banner-depth
      >
        <div className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_78%_18%,rgba(95,51,180,.8),transparent_36%),linear-gradient(125deg,#101323,#172d49_55%,#111827)]" />
        {current.kind === "video" && (
          <>
            {current.poster && <img src={current.poster} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />}
            <video
              key={current.src}
              ref={videoRef}
              src={current.src}
              autoPlay={inView}
              muted={muted}
              loop
              playsInline
              preload={inView ? "auto" : "none"}
              aria-hidden="true"
              className="absolute inset-0 -z-10 h-full w-full object-cover"
            />
          </>
        )}
        <div className="shop-hero-scrim absolute inset-0 -z-10" />
        <div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full bg-fuchsia-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-[35%] -z-10 h-72 w-72 rounded-full bg-cyan-300/20 blur-3xl" />

        <div className="relative grid min-h-[320px] items-center gap-4 px-6 py-8 sm:min-h-[370px] sm:grid-cols-[1.1fr_.9fr] sm:px-10 sm:py-10">
          <div className="relative z-10 max-w-2xl text-white">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/35 bg-black/35 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-white shadow-lg backdrop-blur-md">
              <Sparkles className="shop-hero-icon shop-hero-sparkle h-4 w-4 text-cyan-200" aria-hidden="true" />
              {current.kind === "video" ? current.badge || "À découvrir" : "Sélection Central 20158"}
            </div>
            <h2 className="font-display text-3xl font-black leading-tight drop-shadow-[0_3px_16px_rgba(0,0,0,.8)] sm:text-4xl lg:text-5xl">
              {product?.name ?? (current.kind === "video" ? current.title : "Découvrez nos sélections")}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/90 drop-shadow-[0_2px_8px_rgba(0,0,0,.9)] sm:text-base">
              {product
                ? `${product.tag || "Sélection boutique"} · ${product.price.toLocaleString("fr-FR", { minimumFractionDigits: product.price % 1 ? 2 : 0 })} ${product.currency === "LC" ? "LC" : "€"}`
                : current.kind === "video" ? current.subtitle : "Une sélection à découvrir dans la boutique."}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {product ? (
                <>
                  <button type="button" onClick={() => onOpen(product)} className="shop-hero-cta inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold text-slate-950">
                    <ShoppingBag className="shop-hero-icon h-4 w-4" aria-hidden="true" /> Découvrir le produit
                  </button>
                  <button type="button" onClick={onOpenCart} aria-label={`Ouvrir le panier${cartCount ? `, ${cartCount} article${cartCount > 1 ? "s" : ""}` : ""}`} className="shop-hero-icon-button inline-flex items-center gap-2 rounded-full border border-white/45 bg-black/35 px-4 py-3 text-sm font-bold text-white backdrop-blur-md">
                    <ShoppingCart className="shop-hero-icon h-4 w-4" aria-hidden="true" />
                    Panier{cartCount > 0 && <span className="rounded-full bg-white px-2 py-0.5 text-xs font-black text-slate-900">{cartCount}</span>}
                  </button>
                </>
              ) : (
                <a href="#own" className="shop-hero-cta inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold text-slate-950">
                  <Play className="shop-hero-icon h-4 w-4" aria-hidden="true" /> Explorer la boutique
                </a>
              )}
            </div>
          </div>

          {product ? (
            <button
              type="button"
              onClick={() => onOpen(product)}
              aria-label={`Découvrir ${product.name}`}
              className="shop-hero-product group relative mx-auto aspect-square w-full max-w-[270px] overflow-hidden rounded-[2rem] border border-white/25 bg-white/[0.08] p-3 shadow-[0_28px_80px_-24px_rgba(0,0,0,.8)] backdrop-blur-sm sm:max-w-[310px]"
            >
              <span className="pointer-events-none absolute inset-3 rounded-[1.5rem] border border-white/20" />
              {product.images?.[0]
                ? <img src={product.images[0]} alt={product.name} loading="lazy" className="h-full w-full rounded-[1.5rem] object-contain drop-shadow-2xl transition-transform duration-500 group-hover:scale-105" />
                : <ProductArtwork seed={product.id} category={product.category} label={product.name} className="h-full w-full rounded-[1.5rem] object-cover drop-shadow-2xl transition-transform duration-500 group-hover:scale-105" />}
              <span className="shop-hero-orbit absolute -right-2 top-4 grid h-14 w-14 place-items-center rounded-2xl border border-white/35 bg-white/15 text-cyan-100 shadow-xl backdrop-blur-md" aria-hidden="true">
                <Sparkles className="h-7 w-7" />
              </span>
            </button>
          ) : (
            <div className="pointer-events-none relative hidden min-h-[240px] items-center justify-center sm:flex" aria-hidden="true">
              <div className="shop-hero-orbit grid h-44 w-44 place-items-center rounded-[2.5rem] border border-white/30 bg-white/[0.12] shadow-[0_30px_90px_-25px_rgba(0,0,0,.8)] backdrop-blur-xl">
                <ShoppingBag className="shop-hero-icon h-20 w-20 text-white drop-shadow-[0_0_25px_rgba(103,232,249,.7)]" />
              </div>
              <Sparkles className="shop-hero-sparkle absolute right-[14%] top-[18%] h-8 w-8 text-cyan-200" />
              <Sparkles className="shop-hero-sparkle absolute bottom-[15%] left-[12%] h-6 w-6 text-fuchsia-200" />
            </div>
          )}
        </div>

        <div className="absolute bottom-4 right-4 z-20 flex items-center gap-2 sm:bottom-5 sm:right-6">
          {current.kind === "video" && (
            <button
              type="button"
              onClick={() => setMuted(value => !value)}
              aria-label={muted ? "Activer le son de la vidéo" : "Couper le son de la vidéo"}
              className="shop-hero-icon-button grid h-10 w-10 place-items-center rounded-full border border-white/35 bg-black/45 text-white backdrop-blur-md"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <AudioLines className="h-4 w-4" />}
            </button>
          )}
          {slides.length > 1 && (
            <>
              <button type="button" onClick={() => go(-1)} aria-label="Bannière précédente" className="shop-hero-icon-button grid h-10 w-10 place-items-center rounded-full border border-white/35 bg-black/45 text-white backdrop-blur-md">
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button type="button" onClick={() => go(1)} aria-label="Bannière suivante" className="shop-hero-icon-button grid h-10 w-10 place-items-center rounded-full border border-white/35 bg-black/45 text-white backdrop-blur-md">
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {slides.length > 1 && (
          <div className="absolute bottom-5 left-6 z-20 flex items-center gap-1.5 sm:left-10" role="group" aria-label="Choisir une bannière">
            {slides.map((slide, dotIndex) => (
              <button
                key={slide.kind === "product" ? `product-${slide.product.id}` : `video-${slide.src}`}
                type="button"
                onClick={() => setIndex(dotIndex)}
                aria-label={`Afficher la bannière ${dotIndex + 1}`}
                aria-pressed={dotIndex === index}
                className={`h-2 rounded-full transition-all ${dotIndex === index ? "w-7 bg-white shadow-[0_0_12px_rgba(255,255,255,.8)]" : "w-2 bg-white/55 hover:bg-white"}`}
              />
            ))}
          </div>
        )}

        {current.kind === "video" && (
          <span className="pointer-events-none absolute right-5 top-5 z-10 hidden items-center gap-1 rounded-full border border-white/20 bg-black/35 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/90 backdrop-blur sm:inline-flex">
            <AudioLines className="h-3 w-3" aria-hidden="true" /> Vidéo
          </span>
        )}
      </div>
    </section>
  );
};

export default ShopHeroBanner;
