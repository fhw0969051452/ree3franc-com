import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { ShopProduct } from "@/data/shopProducts";
import type { ShopAppearance } from "@/lib/shopStore";
import { ProductCard } from "./ProductGrid";

/** Rangée de produits à défilement automatique en boucle (pause au survol / au toucher / bouton). */
export const AutoScrollRow = ({ products, look, onOpen, onAdd, speed = 0.45 }: {
  products: ShopProduct[]; look: ShopAppearance; onOpen: (p: ShopProduct) => void; onAdd: (p: ShopProduct) => void; speed?: number;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const hold = useRef(false);
  const [playing, setPlaying] = useState(() => typeof window === "undefined" || !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const loop = products.length >= 6;
  const list = loop ? [...products, ...products] : products;

  useEffect(() => {
    const el = ref.current;
    if (!el || !playing || !loop) return;
    let raf = 0, acc = 0;
    const tick = () => {
      if (!hold.current) {
        acc += speed;
        const step = Math.floor(acc);
        if (step) { el.scrollLeft += step; acc -= step; }
        const half = el.scrollWidth / 2;
        if (el.scrollLeft >= half) el.scrollLeft -= half;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, loop, speed]);

  const nudge = (dir: number) => {
    const el = ref.current;
    if (!el) return;
    const half = el.scrollWidth / 2;
    if (loop && dir < 0 && el.scrollLeft < el.clientWidth) el.scrollLeft += half;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div className="relative" onPointerEnter={() => { hold.current = true; }} onPointerLeave={() => { hold.current = false; }}
      onTouchStart={() => { hold.current = true; }} onTouchEnd={() => { window.setTimeout(() => { hold.current = false; }, 2500); }}
      onFocusCapture={() => { hold.current = true; }} onBlurCapture={() => { hold.current = false; }}>
      <div ref={ref} className="no-scrollbar flex gap-3 overflow-x-auto pb-2" role="list" tabIndex={-1}>
        {list.map((p, i) => (
          <div key={`${p.id}-${i}`} role="listitem" aria-hidden={i >= products.length || undefined} className="w-[46%] shrink-0 sm:w-[30%] lg:w-[19%]">
            <ProductCard p={p} look={look} onOpen={onOpen} onAdd={onAdd} className="h-full" />
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 right-0 flex items-center justify-between px-1">
        <button type="button" onClick={() => nudge(-1)} aria-label="Défiler à gauche" className="pointer-events-auto rounded-full bg-black/55 p-2 text-white" data-no-glass><ChevronLeft className="h-5 w-5" /></button>
        <button type="button" onClick={() => nudge(1)} aria-label="Défiler à droite" className="pointer-events-auto rounded-full bg-black/55 p-2 text-white" data-no-glass><ChevronRight className="h-5 w-5" /></button>
      </div>
      {loop && (
        <button type="button" onClick={() => setPlaying(v => !v)} aria-label={playing ? "Mettre en pause le défilement" : "Reprendre le défilement"} className="absolute -top-9 right-0 rounded-full border bg-card/80 p-1.5" data-no-glass>
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
};
