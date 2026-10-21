import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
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
    <div className="relative w-full overflow-hidden" style={{ height: look.heroHeight, borderRadius: look.cardRadius + 6 }}>
      {current.image.startsWith("linear-gradient")
        ? <div className="absolute inset-0" style={{ background: current.image }} />
        : <img src={current.image} alt={current.title} className="absolute inset-0 h-full w-full object-cover" />}
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/20 to-transparent" />
      <div className="absolute bottom-5 left-5 max-w-[70%] text-white drop-shadow">
        {current.title && <h2 className="font-display text-2xl font-extrabold sm:text-4xl">{current.title}</h2>}
        {current.subtitle && <p className="mt-1 text-sm sm:text-base">{current.subtitle}</p>}
      </div>
    </div>
  );
  return (
    <section className="container mx-auto px-3 pt-4 sm:px-4 lg:px-8" data-testid="shop-banners">
      <div className="relative">
        {current.link ? <a href={current.link} target={/^https?:/.test(current.link) ? "_blank" : undefined} rel="noreferrer">{content}</a> : content}
        {banners.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Bannière précédente" className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white"><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" onClick={() => go(1)} aria-label="Bannière suivante" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white"><ChevronRight className="h-5 w-5" /></button>
          </>
        )}
      </div>
    </section>
  );
};
