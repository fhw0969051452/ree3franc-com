import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { loadAppearance, loadBanners, SHOP_STORE_EVENT, type ShopBanner } from "@/lib/shopStore";

/** Bannières de la boutique, modifiables à la main depuis le studio administrateur. */
const DEFAULT_BANNERS: ShopBanner[] = [
  { id: "d1", image: "linear-gradient(120deg,#e62e04,#ff8a00 55%,#ffd200)", title: "Méga soldes multi-marketplaces", subtitle: "AliExpress, Amazon, eBay, Temu… tout en un seul endroit" },
  { id: "d2", image: "linear-gradient(120deg,#4f46e5,#9333ea 55%,#ec4899)", title: "Nouveautés anime & manga", subtitle: "Figurines, collectors, vêtements et plus encore" },
  { id: "d3", image: "linear-gradient(120deg,#047857,#14b8a6 55%,#38bdf8)", title: "Livraison suivie & paiement sécurisé", subtitle: "Carte bancaire, PayPal, Apple Pay, Google Pay" },
];

export const ShopBanners = () => {
  const [banners, setBanners] = useState<ShopBanner[]>(() => { const b = loadBanners(); return b.length ? b : DEFAULT_BANNERS; });
  const [look, setLook] = useState(() => loadAppearance());
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const sync = () => { { const b = loadBanners(); setBanners(b.length ? b : DEFAULT_BANNERS); } setLook(loadAppearance()); };
    window.addEventListener(SHOP_STORE_EVENT, sync);
    return () => window.removeEventListener(SHOP_STORE_EVENT, sync);
  }, []);
  useEffect(() => {
    if (banners.length < 2) return;
    const timer = setInterval(() => setIndex(i => (i + 1) % banners.length), 5000);
    return () => clearInterval(timer);
  }, [banners.length]);
  if (!banners.length) return null;
  const current = banners[index % banners.length];
  const go = (step: number) => setIndex(i => (i + step + banners.length) % banners.length);
  const content = (
    <div className="shop-campaign-banner relative w-full overflow-hidden" data-banner-depth style={{ height: look.heroHeight, borderRadius: look.cardRadius + 6 }}>
      {current.image.startsWith("linear-gradient")
        ? <div className="absolute inset-0" aria-hidden="true" style={{ background: current.image }} />
        : <img src={current.image} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      <div className="shop-campaign-shade absolute inset-0" />
      <div className="absolute bottom-5 left-5 z-10 max-w-[70%] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,.9)] sm:bottom-7 sm:left-7">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-black/35 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-sm">
          <Sparkles className="shop-campaign-icon h-3.5 w-3.5 text-cyan-100" aria-hidden="true" /> Central 20158
        </div>
        {current.title && <h2 className="font-display text-2xl font-extrabold sm:text-4xl">{current.title}</h2>}
        {current.subtitle && <p className="mt-1 text-sm sm:text-base">{current.subtitle}</p>}
      </div>
      <Sparkles className="shop-campaign-orbit pointer-events-none absolute right-[16%] top-[20%] z-10 hidden h-12 w-12 text-white/85 drop-shadow-[0_0_18px_rgba(255,255,255,.85)] sm:block" aria-hidden="true" />
    </div>
  );
  return (
    <section className="container mx-auto px-3 pt-4 sm:px-4 lg:px-8" data-testid="shop-banners">
      <div className="relative">
        {current.link ? <a href={current.link} target={/^https?:/.test(current.link) ? "_blank" : undefined} rel="noreferrer">{content}</a> : content}
        {banners.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Bannière précédente" className="shop-hero-icon-button absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/35 bg-black/55 p-2 text-white backdrop-blur"><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" onClick={() => go(1)} aria-label="Bannière suivante" className="shop-hero-icon-button absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/35 bg-black/55 p-2 text-white backdrop-blur"><ChevronRight className="h-5 w-5" /></button>
          </>
        )}
      </div>
    </section>
  );
};
