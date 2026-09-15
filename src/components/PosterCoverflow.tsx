import { useCallback, useEffect, useMemo, useRef, useState } from "react";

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
  items = [],
  onSelect,
  activeId,
  className = "",
}: {
  items: AnyItem[];
  onSelect?: (item: AnyItem) => void;
  activeId?: any;
  className?: string;
}) {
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
  const maxIndex = Math.max(count - 1, 0);

  const setOffsetClamped = useCallback(
    (v: number) => {
      const clamped = Math.min(Math.max(v, 0), maxIndex);
      offsetRef.current = clamped;
      setOffset(clamped);
      return clamped;
    },
    [maxIndex],
  );

  // Inertie + magnétisme doux vers la carte centrale
  useEffect(() => {
    const tick = () => {
      if (!dragging.current) {
        if (Math.abs(velocity.current) > 0.0008) {
          setOffsetClamped(offsetRef.current + velocity.current);
          velocity.current *= 0.92;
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
  }, [setOffsetClamped]);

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
    console.log("[cf] endDrag", pendingIndex.current, movedDistance.current);
    const idx = pendingIndex.current;
    pendingIndex.current = null;
    if (idx != null && movedDistance.current < 8 && items[idx]) {
      velocity.current = 0;
      setOffsetClamped(idx);
      onSelect?.(items[idx]);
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

  const centerIndex = Math.round(offset);
  const visible = useMemo(() => {
    const from = Math.max(0, centerIndex - WINDOW);
    const to = Math.min(maxIndex, centerIndex + WINDOW);
    const out: { item: AnyItem; index: number }[] = [];
    for (let i = from; i <= to; i += 1) out.push({ item: items[i], index: i });
    return out;
  }, [centerIndex, items, maxIndex]);

  if (!count) return null;

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden rounded-[2rem] border border-[var(--theme-border-soft)] bg-black/45 ${className}`}
      style={{ height: 460, perspective: 1400, touchAction: "pan-y" }}
      data-testid="poster-coverflow"
      tabIndex={0}
      role="listbox"
      aria-label="Défilement 3D du catalogue"
      onKeyDown={(e) => {
        engaged.current = true;
        if (e.key === "ArrowRight") setOffsetClamped(Math.round(offsetRef.current) + 1);
        if (e.key === "ArrowLeft") setOffsetClamped(Math.round(offsetRef.current) - 1);
        if (e.key === "Enter") onSelect?.(items[centerIndex]);
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.12),transparent_65%)]" />
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-black/80 to-transparent z-20" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-black/80 to-transparent z-20" />

      <div className="pointer-events-none absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
        {visible.map(({ item, index }) => {
          const p = index - offset;
          const abs = Math.abs(p);
          const dir = Math.sign(p);
          const centered = abs < 0.5;
          // Au centre : de face. Sur les côtés : sur la tranche (±80°).
          const rotate = centered ? p * 16 : dir * Math.min(80, 30 + (abs - 0.5) * 42);
          const x = p * 150 + dir * Math.min(abs, 6) * 34;
          const z = centered ? 140 - abs * 80 : -abs * 120;
          const scale = centered ? 1.06 - abs * 0.12 : Math.max(0.6, 1 - abs * 0.09);
          const opacity = abs > WINDOW - 1 ? 0 : Math.max(0.15, 1 - abs * 0.11);
          const isActive = activeId != null && activeId === item?.id;

          return (
            <button
              key={item?.id ?? index}
              type="button"
              onMouseEnter={() => {
                holding.current = centered;
              }}
              onMouseLeave={() => {
                holding.current = false;
              }}
              onPointerDown={() => { pendingIndex.current = index; }}
              className="pointer-events-auto absolute left-1/2 top-1/2 overflow-hidden rounded-2xl border bg-[#0b1020] text-left shadow-2xl"
              style={{
                width: 220,
                height: 330,
                marginLeft: -110,
                marginTop: -165,
                transform: `translate3d(${x}px,0,${z}px) rotateY(${-rotate}deg) scale(${scale})`,
                transformStyle: "preserve-3d",
                zIndex: 100 - Math.round(abs * 10),
                opacity,
                borderColor: isActive ? "rgba(252,211,77,0.8)" : centered ? "rgba(125,211,252,0.6)" : "rgba(255,255,255,0.12)",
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
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 p-3 text-center text-xs text-white/60">
                  {itemTitle(item)}
                </div>
              )}
              {centered && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-3">
                  <p className="truncate text-[13px] font-bold text-white drop-shadow">{itemTitle(item)}</p>
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="pointer-events-none absolute bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-full border border-white/10 bg-black/60 px-3 py-1 text-[11px] text-white/70 backdrop-blur-sm">
        {centerIndex + 1} / {count} · glissez ou molette pour parcourir
      </div>
    </div>
  );
}
