import { Children, CSSProperties, ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Move } from "lucide-react";

const POS_KEY = "lovanet.dock.pos.v1";
const ORDER_KEY = "lovanet.dock.order.v1";
const NAV_POS_KEY = "lovanet.nav.position";
const LONG_PRESS_MS = 300;

type Pos = { x: number; y: number };
type DockNav = "top" | "bottom" | "left" | "right";

const isDockNav = (value: string | null | undefined): value is DockNav =>
  value === "top" || value === "bottom" || value === "left" || value === "right";

/** Position du menu du site (mode orientation) : la barre s'ancre à côté de lui. */
const readNavPosition = (): DockNav => {
  if (typeof document !== "undefined") {
    const el = document.querySelector<HTMLElement>(".site-navbar");
    const attr = el?.getAttribute("data-nav-position");
    if (isDockNav(attr)) return attr;
  }
  try {
    const stored = localStorage.getItem(NAV_POS_KEY);
    if (isDockNav(stored)) return stored;
  } catch {
    /* ignore */
  }
  return "bottom";
};

/**
 * Barre d'outils horizontale en verre : rangée sous la barre de menu par
 * défaut, déployée au-dessus du menu quand on l'ouvre, et repositionnée
 * selon le mode d'orientation du menu (haut / bas / gauche / droite).
 */
export const FloatingDock = ({ children }: { children: ReactNode }) => {
  const [collapsed, setCollapsed] = useState(true);
  const [navPos, setNavPos] = useState<DockNav>(readNavPosition);
  const [pos, setPos] = useState<Pos | null>(() => {
    try {
      const raw = localStorage.getItem(POS_KEY);
      return raw ? (JSON.parse(raw) as Pos) : null;
    } catch {
      return null;
    }
  });
  const rootRef = useRef<HTMLDivElement>(null);

  const slots = Children.toArray(children);
  const [order, setOrder] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(ORDER_KEY);
      const parsed = raw ? (JSON.parse(raw) as number[]) : null;
      if (parsed && parsed.length === slots.length) return parsed;
    } catch {
      /* ignore */
    }
    return slots.map((_, i) => i);
  });
  useEffect(() => {
    setOrder((o) => (o.length === slots.length ? o : slots.map((_, i) => i)));
  }, [slots.length]);
  useEffect(() => {
    try {
      localStorage.setItem(ORDER_KEY, JSON.stringify(order));
    } catch {
      /* ignore */
    }
  }, [order]);

  /* ---- Suit le mode d'orientation du menu ---- */
  useEffect(() => {
    const sync = () => setNavPos(readNavPosition());
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-nav-position"],
    });
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", sync);
      window.removeEventListener("orientationchange", sync);
    };
  }, []);

  /* ---- Ancrage : rangée sous le menu par défaut, déployée au-dessus ---- */
  const measure = useCallback(() => {
    if (pos) return;
    const nav = document.querySelector<HTMLElement>(".site-navbar");
    const hidden =
      !nav ||
      nav.classList.contains("site-navbar--idle-hidden") ||
      nav.getAttribute("data-nav-visible") === "false";
    const r = hidden ? null : nav.getBoundingClientRect();
    const style: CSSProperties = {};
    if (navPos === "top") {
      style.left = "50%";
      style.transform = "translateX(-50%)";
      style.top = collapsed ? 2 : r ? r.bottom + 10 : 10;
    } else if (navPos === "left") {
      style.top = "50%";
      style.transform = "translateY(-50%)";
      style.left = collapsed ? 2 : r ? r.right + 10 : 10;
    } else if (navPos === "right") {
      style.top = "50%";
      style.transform = "translateY(-50%)";
      style.right = collapsed ? 2 : r ? Math.max(2, window.innerWidth - r.left + 10) : 10;
    } else {
      style.left = "50%";
      style.transform = "translateX(-50%)";
      style.bottom = collapsed ? 2 : r ? Math.max(2, window.innerHeight - r.top + 10) : 10;
    }
    setAnchor((prev) => (sameStyle(prev, style) ? prev : style));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navPos, collapsed, pos]);
  const [anchor, setAnchor] = useState<CSSProperties>({});

  useEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    if (pos) return;
    let raf = 0;
    const onShift = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        measure();
      });
    };
    onShift();
    window.addEventListener("scroll", onShift, { passive: true });
    window.addEventListener("resize", onShift);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onShift);
      window.removeEventListener("resize", onShift);
    };
  }, [pos, measure]);

  /* ---- Déplacement libre de toute la barre ---- */
  const moveRef = useRef<{ dx: number; dy: number } | null>(null);
  const onBarPointerDown = useCallback((e: React.PointerEvent) => {
    const el = rootRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    moveRef.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
    (e.target as Element).setPointerCapture?.(e.pointerId);
    e.preventDefault();
  }, []);
  const onBarPointerMove = useCallback((e: React.PointerEvent) => {
    const m = moveRef.current;
    const el = rootRef.current;
    if (!m || !el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.min(Math.max(2, e.clientX - m.dx), window.innerWidth - rect.width - 2);
    const y = Math.min(Math.max(2, e.clientY - m.dy), window.innerHeight - rect.height - 2);
    setPos({ x, y });
  }, []);
  const onBarPointerUp = useCallback(() => {
    if (moveRef.current && pos) {
      try {
        localStorage.setItem(POS_KEY, JSON.stringify(pos));
      } catch {
        /* ignore */
      }
    }
    moveRef.current = null;
  }, [pos]);

  /* ---- Réorganisation individuelle des icônes ---- */
  const pressTimer = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const clearPress = () => {
    if (pressTimer.current) window.clearTimeout(pressTimer.current);
    pressTimer.current = null;
  };

  const onSlotPointerDown = (slotPos: number) => (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    clearPress();
    pressTimer.current = window.setTimeout(() => setDragIndex(slotPos), LONG_PRESS_MS);
  };

  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const onSlotPointerMove = (e: React.PointerEvent) => {
    if (dragIndex === null) return;
    e.preventDefault();
    const panel = panelRef.current;
    if (!panel) return;
    const items = Array.from(panel.querySelectorAll<HTMLElement>("[data-dock-slot]"));
    let target = dragIndex;
    items.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      if (e.clientX > r.left && e.clientX < r.right) target = i;
    });
    if (target !== dragIndex) {
      setOrder((prev) => {
        const next = [...prev];
        const [m] = next.splice(dragIndex, 1);
        next.splice(target, 0, m);
        return next;
      });
      setDragIndex(target);
    }
  };

  const onSlotPointerUp = () => {
    clearPress();
    setDragIndex(null);
  };

  const RevealIcon =
    navPos === "top" ? ChevronDown : navPos === "left" ? ChevronRight : navPos === "right" ? ChevronLeft : ChevronUp;
  const HideIcon =
    navPos === "top" ? ChevronUp : navPos === "left" ? ChevronLeft : navPos === "right" ? ChevronRight : ChevronDown;

  return (
    <div
      ref={rootRef}
      className="floating-dock"
      data-collapsed={collapsed}
      data-dock-nav={navPos}
      style={pos ? { top: `${pos.y}px`, left: `${pos.x}px`, transform: "none" } : anchor}
      data-testid="floating-dock"
    >
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="floating-dock-handle"
        aria-label={collapsed ? "Afficher les outils" : "Masquer les outils"}
        data-testid="floating-dock-handle"
      >
        {collapsed ? <RevealIcon className="h-4 w-4" /> : <HideIcon className="h-4 w-4" />}
      </button>
      <div className="floating-dock-panel" ref={panelRef}>
        <div
          className="floating-dock-move"
          onPointerDown={onBarPointerDown}
          onPointerMove={onBarPointerMove}
          onPointerUp={onBarPointerUp}
          onPointerCancel={onBarPointerUp}
          onDoubleClick={() => {
            setPos(null);
            try {
              localStorage.removeItem(POS_KEY);
            } catch {
              /* ignore */
            }
          }}
          title="Déplacer la barre (double-clic pour réinitialiser)"
          aria-label="Déplacer la barre d'outils"
          role="button"
        >
          <Move className="h-4 w-4" />
        </div>
        {order.map((childIndex, slotPos) => (
          <div
            key={`dock-slot-${childIndex}`}
            data-dock-slot
            data-dock-dragging={dragIndex === slotPos ? "true" : undefined}
            onPointerDown={onSlotPointerDown(slotPos)}
            onPointerMove={onSlotPointerMove}
            onPointerUp={onSlotPointerUp}
            onPointerCancel={onSlotPointerUp}
            style={dragIndex === slotPos ? { touchAction: "none" } : undefined}
          >
            {slots[childIndex]}
          </div>
        ))}
      </div>
    </div>
  );
};

const sameStyle = (a: CSSProperties, b: CSSProperties) => JSON.stringify(a) === JSON.stringify(b);

export const FloatingDockSlot = ({ children }: { children: ReactNode }) => (
  <div className="floating-dock-slot">{children}</div>
);

export default FloatingDock;
