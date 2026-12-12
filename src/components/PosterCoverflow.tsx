import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { wrapTrailerIndex } from "@/lib/infiniteTrailers";
import { useVariedDiscoveryCards } from "@/lib/carouselVariety";

type AnyItem = Record<string, any>;

const itemImage = (item: AnyItem) =>
  item?.coverImage?.extraLarge || item?.coverImage?.large || item?.cover || item?.image || item?.bannerImage || "";

const itemTitle = (item: AnyItem) =>
  (typeof item?.title === "string" ? item.title : null) ||
  item?.title?.userPreferred ||
  item?.title?.english ||
  item?.title?.romaji ||
  item?.name ||
  "Sans titre";

const WINDOW = 7; // cartes visibles de chaque côté du centre

/**
 * Coverflow 3D libre : les posters arrivent du côté droit, glissent vers le
 * centre où ils se présentent de face, puis repartent sur la tranche.
 * Défilement libre à la molette, au glisser ou aux flèches — aucune rotation
 * automatique, et la carte centrale reste de face au survol.
 */
export default function PosterCoverflow({
  items: sourceItems = [],
  onSelect,
  activeId,
  className = "",
  infinite: infiniteProp = false,
  autoRotate = false,
  borderless = false,
  compact = false,
}: {
  items: AnyItem[];
  onSelect?: (item: AnyItem) => void;
  activeId?: any;
  className?: string;
  infinite?: boolean;
  autoRotate?: boolean;
  borderless?: boolean;
  compact?: boolean;
}) {
  const items = useVariedDiscoveryCards(sourceItems, 'poster-coverflow');
  // Démarre décalé : plusieurs affiches visibles, aucune carte « en attente »
  // au centre avant le premier geste de défilement.
  const [offset, setOffset] = useState(3.5);
  const offsetRef = useRef(3.5);
  const engaged = useRef(false);
  const velocity = useRef(0);
  const raf = useRef<number>();
  const dragging = useRef(false);
  const holding = useRef(false);
  const last = useRef({ x: 0, t: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const count = items.length;
  // Le flux boucle toujours : plus de fin de liste qui bloque le défilement.
  const infinite = infiniteProp || count > 1;
  const maxIndex = Math.max(count - 1, 0);

  const setOffsetClamped = useCallback(
    (v: number) => {
      const clamped = infinite && count > 0 ? wrapTrailerIndex(v, count) : Math.min(Math.max(v, 0), maxIndex);
      offsetRef.current = clamped;
      setOffset(clamped);
      return clamped;
    },
    [maxIndex, infinite, count],
  );

  // Inertie + magnétisme doux vers la carte centrale
  useEffect(() => {
    let previous = performance.now();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const tick = (time: number) => {
      const elapsed = Math.min(64, time - previous) / 16.667;
      previous = time;
      if (!dragging.current) {
        if (Math.abs(velocity.current) > 0.0008) {
          setOffsetClamped(offsetRef.current + velocity.current);
          velocity.current *= 0.92;
        } else if (autoRotate && !holding.current && !document.hidden && !reduced.matches) {
          setOffsetClamped(offsetRef.current + 0.006 * elapsed);
        } else if (!holding.current && engaged.current) {
          velocity.current = 0;
          const target = Math.round(offsetRef.current);
          const diff = target - offsetRef.current;
          if (Math.abs(diff) > 0.001) setOffsetClamped(offsetRef.current + diff * 0.16);
        }
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [setOffsetClamped, autoRotate]);

  const pendingIndex = useRef<number | null>(null);
  const pointerStartX = useRef(0);
  const movedDistance = useRef(0);

  const onPointerDown = (e: React.PointerEvent) => {
    dragging.current = true;
    engaged.current = true;
    velocity.current = 0;
    pointerStartX.current = e.clientX;
    movedDistance.current = 0;
    last.current = { x: e.clientX, t: performance.now() };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    movedDistance.current = Math.abs(e.clientX - pointerStartX.current);
    const dx = e.clientX - last.current.x;
    if (!dx) return;
    const step = dx / 150;
    setOffsetClamped(offsetRef.current - step);
    velocity.current = -step * 0.6;
    last.current = { x: e.clientX, t: performance.now() };
  };
  const endDrag = (e: React.PointerEvent) => {
    dragging.current = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    } catch {
      /* ignore */
    }
    // Tap sur une carte : la centrer et ouvrir son trailer.
    const idx = pendingIndex.current;
    pendingIndex.current = null;
    const itemIndex = idx == null ? null : infinite ? wrapTrailerIndex(idx, count) : idx;
    if (itemIndex != null && movedDistance.current < 8 && items[itemIndex]) {
      velocity.current = 0;
      setOffsetClamped(itemIndex);
      onSelect?.(items[itemIndex]);
    }
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!delta) return;
      e.preventDefault();
      engaged.current = true;
      velocity.current = 0;
      setOffsetClamped(offsetRef.current + delta / 240);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [setOffsetClamped]);

  // Flèches du clavier utilisables sans focus tant que le carrousel est visible.
  const inView = useRef(false);
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(entries => { inView.current = entries.some(entry => entry.isIntersecting); }, { threshold: 0.3 });
    io.observe(el);
    const onKey = (e: KeyboardEvent) => {
      if (!inView.current || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true'], [role='slider'], [role='combobox'], [role='listbox'], iframe, video")) return;
      e.preventDefault();
      engaged.current = true;
      velocity.current = 0;
      setOffsetClamped(Math.round(offsetRef.current) + (e.key === "ArrowRight" ? 1 : -1));
    };
    window.addEventListener("keydown", onKey);
    return () => { io.disconnect(); window.removeEventListener("keydown", onKey); };
  }, [setOffsetClamped]);

  const centerIndex = Math.round(offset);
  const visible = useMemo(() => {
    const from = infinite ? centerIndex - Math.min(WINDOW, Math.floor((count - 1) / 2)) : Math.max(0, centerIndex - WINDOW);
    const to = infinite ? from + Math.min(count, WINDOW * 2 + 1) - 1 : Math.min(maxIndex, centerIndex + WINDOW);
    const out: { item: AnyItem; index: number }[] = [];
    for (let i = from; i <= to; i += 1) out.push({ item: items[infinite ? wrapTrailerIndex(i, count) : i], index: i });
    return out;
  }, [centerIndex, items, maxIndex, infinite, count]);

  if (!count) return null;

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden ${borderless ? "bg-transparent" : "coverflow-pearl-banner rounded-[2rem] border border-[var(--theme-border-soft)] bg-background/60 py-10"} ${className}`}
      style={{ height: compact ? 500 : 660, perspective: 1400, touchAction: "pan-y" }}
      data-testid="poster-coverflow"
      data-count={count}
      data-infinite={infinite}
      data-position={offset}
      tabIndex={0}
      role="listbox"
      aria-label="Défilement 3D du catalogue"
      onKeyDown={(e) => {
        engaged.current = true;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          e.stopPropagation();
          velocity.current = 0;
          setOffsetClamped(Math.round(offsetRef.current) + (e.key === "ArrowRight" ? 1 : -1));
        }
        if (e.key === "Enter") onSelect?.(items[infinite ? wrapTrailerIndex(centerIndex, count) : centerIndex]);
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      {!borderless && <div className="coverflow-glow pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.12),transparent_65%)]" />}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-black/40 to-transparent z-20 coverflow-fade coverflow-fade-left" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-black/40 to-transparent z-20 coverflow-fade coverflow-fade-right" />

      <div className="pointer-events-none absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
        {visible.map(({ item, index }) => {
          const p = index - offset;
          const abs = Math.abs(p);
          const dir = Math.sign(p);
          const centered = abs < 0.5;
          // Au centre : de face. Sur les côtés : sur la tranche (±80°).
          const rotate = centered ? p * 16 : dir * Math.min(80, 30 + (abs - 0.5) * 42);
          const x = p * (compact ? 155 : 195) + dir * Math.min(abs, 6) * (compact ? 34 : 44);
          const z = centered ? 140 - abs * 80 : -abs * 120;
          const scale = centered ? 1.06 - abs * 0.12 : Math.max(0.6, 1 - abs * 0.09);
          const opacity = abs > WINDOW - 1 ? 0 : Math.max(0.55, 1 - abs * 0.07);
          const isActive = activeId != null && activeId === item?.id;

          return (
            <button
              data-no-glass
              key={item?.id ?? index}
              type="button"
              onMouseEnter={() => {
                holding.current = centered;
              }}
              onMouseLeave={() => {
                holding.current = false;
              }}
              onPointerDown={() => { pendingIndex.current = index; }}
              className={`pointer-events-auto absolute left-1/2 top-1/2 overflow-hidden rounded-lg bg-background p-0 text-left shadow-2xl ${borderless ? "border-0" : "border"}`}
              style={{
                width: compact ? 230 : 285,
                height: compact ? 345 : 428,
                marginLeft: compact ? -115 : -142.5,
                marginTop: compact ? -172.5 : -214,
                transform: `translate3d(${x}px,0,${z}px) rotateY(${-rotate}deg) scale(${scale})`,
                transformStyle: "preserve-3d",
                zIndex: 100 - Math.round(abs * 10),
                opacity,
                borderColor: isActive ? "hsl(var(--primary))" : "hsl(var(--border))",
                transition: dragging.current ? "none" : "border-color 200ms ease",
                willChange: "transform, opacity",
              }}
              aria-label={itemTitle(item)}
              data-testid={`coverflow-card-${item?.id ?? index}`}
            >
              {itemImage(item) ? (
                <img
                  src={itemImage(item)}
                  alt={itemTitle(item)}
                  loading="lazy"
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{ filter: "brightness(1.12) contrast(1.1) saturate(1.25)" }}
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 p-3 text-center text-xs text-white/60">
                  {itemTitle(item)}
                </div>
              )}
              {centered && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-3">
                  <p className="truncate text-[15px] font-bold text-white drop-shadow">{itemTitle(item)}</p>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {!borderless && <div className="pointer-events-none absolute bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-full border border-white/10 bg-black/60 px-3 py-1 text-[11px] text-white/70 backdrop-blur-sm">
        Glissez ou molette pour parcourir
      </div>}
    </div>
  );
}
