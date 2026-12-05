import { Rubrics3DCarousel } from "./Rubrics3DCarousel";
import { useMenuGlassCycle } from "@/hooks/useMenuGlassCycle";
import { clampNavFloat, loadNavFloat, saveNavFloat, resizeNavFloat, type NavFloat, type NavResizeEdge } from "@/lib/navFloat";
import {
  MENU_MIRROR_EVENT,
  advanceMirrorTap,
  readMenuMirror,
  saveMenuMirror,
  type MenuMirror,
} from "@/lib/menuMirror";
import { rubricAriaName } from "@/lib/rubricNames";
import { MediaPreferenceControls } from './MediaPreferenceControls';
import { MenuFinishControl } from "./MenuFinishControl";
import { useIsMobile } from "@/hooks/use-mobile";
import { Slider } from "@/components/ui/slider";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Compass,
  Film,
  Video,
  UserRound,
  Home,
  Mail,
  Play,
  ShoppingBag,
  Sparkles,
  Trophy,
  Bot,
  PanelLeft,
  PanelRight,
  PanelTop,
  PanelBottom,
  Pin,
  PinOff,
  Languages,
  BookOpen,
  LayoutGrid,
  GripHorizontal,
  Maximize2,
  Minimize2,
  RotateCcw,
  FlipHorizontal2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { useCart } from "@/context/CartContext";
import { motion } from "framer-motion";
import { useLocale } from "@/contexts/LocaleContext";
import { menuText } from "@/lib/menuI18n";
import { catalogText } from "@/lib/catalogI18n";

import BackgroundVideoPicker from "@/components/BackgroundVideoPicker";
import SiteModePicker from "@/components/SiteModePicker";
import HelpBubble from "@/components/HelpBubble";
import { UserProfileWidget } from "@/components/UserProfileWidget";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { MobileNavFloater } from "@/components/MobileNavFloater";
import { NavSuggestionsBar } from "@/components/NavSuggestionsBar";
import siteLogoAsset from "@/assets/branding/central-pearl-original-v29.jpg.asset.json";
import { UI_LANGUAGES, type UiKey } from "@/lib/uiI18n";
import { pageCopy } from "@/lib/pageCopy";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import "./MobileNavigation.css";

const navTestIds: Record<string, string> = {
  "/": "navbar-home-link",
  "/moments": "navbar-anime-moments-link",
  "/monde": "navbar-discover-link",
  "/magasin": "navbar-shop-link",
  "/actus": "navbar-news-link",
};

// Static per-rubric font colours (like platform pills), never animated.
const DESTINATIONS = [
  { to: "/", key: "central", icon: Home, color: "#4ade80" },
  { to: "/moments", key: "moments", icon: Film, color: "#f472b6" },
  { to: "/chaines", key: "channels", icon: Video, color: "var(--theme-neon-a)" },
  { to: "/cinema", key: "cinema", icon: Play, color: "#f87171" },
  { to: "/prochainement", key: "upcoming", icon: Play, color: "#fb923c" },
  { to: "/selection", key: "selection", icon: Film, color: "#a78bfa" },
  { to: "/studio-ia", key: "studio", icon: Bot, color: "#22d3ee" },
  { to: "/monde", key: "world", icon: Compass, color: "#38bdf8" },
  { to: "/actus", key: "news", icon: Sparkles, color: "#facc15" },
  { to: "/magasin", key: "shop", icon: ShoppingBag, color: "#34d399" },
  { to: "/nous-ecrire", key: "contact", icon: Mail, color: "#e879f9" },
  { to: "/podium", key: "podium", icon: Trophy, color: "#fbbf24" },
] satisfies Array<{ to: string; key: UiKey; icon: typeof Home; color: string }>;

const DESTINATION_COLORS: Record<string, string> = Object.fromEntries(
  DESTINATIONS.map((d) => [d.to, d.color]),
);
const FALLBACK_RUBRIC_COLOR = "#60a5fa";

const desktopSlotCount = 10;
const menuRotationIntervalMs = 10000;
const NAV_IDLE_MS = 60000;
const NAV_HOVER_COLLAPSE_MS = 2500;
const HOVER_MEDIA_QUERY = "(hover: hover) and (pointer: fine)";
const prefersHover = () =>
  typeof window !== "undefined" && window.matchMedia?.(HOVER_MEDIA_QUERY)?.matches === true;
const NAV_POSITION_KEY = "lovanet.nav.position";
const NAV_POSITION_DEFAULT_VERSION_KEY = "ree3franc.nav.position-default-version";
const NAV_POSITION_DEFAULT_VERSION = "top-v2";

type NavPosition = "top" | "bottom" | "left" | "right";
const NAV_PINNED_KEY = "ree3franc.nav.pinned";
const NAV_PINNED_DEFAULT_VERSION_KEY = "central20158.nav.pinned-default-version";
const NAV_PINNED_DEFAULT_VERSION = "pinned-v1";
/** The owner wants the bar fixed and always visible by default; visitors can still unpin it. */
const getStoredNavPinned = (): boolean => {
  if (typeof window === "undefined") return true;
  if (localStorage.getItem(NAV_PINNED_DEFAULT_VERSION_KEY) !== NAV_PINNED_DEFAULT_VERSION) {
    localStorage.setItem(NAV_PINNED_KEY, "1");
    localStorage.setItem(NAV_PINNED_DEFAULT_VERSION_KEY, NAV_PINNED_DEFAULT_VERSION);
    return true;
  }
  return localStorage.getItem(NAV_PINNED_KEY) !== "0";
};
const RUBRICS_PANEL_KEY = "central20158.rubrics-panel.v2";

type PanelRect = { x: number; y: number; width: number; height: number };
const defaultPanelRect = (): PanelRect => {
  // Compact opening size chosen by the owner to limit movement; content scales to fit.
  const width = Math.min(400, window.innerWidth - 32);
  const height = Math.min(window.innerWidth < 768 ? 640 : 320, window.innerHeight - 128);
  return clampPanelRect({ x: (window.innerWidth - width) / 2, y: (window.innerHeight - height - 60) / 2, width, height });
};
const clampPanelRect = (rect: PanelRect): PanelRect => {
  const width = Math.min(Math.max(280, rect.width), window.innerWidth - 32);
  const height = Math.min(Math.max(220, rect.height), window.innerHeight - 104);
  return {
    width,
    height,
    x: Math.min(Math.max(16, rect.x), Math.max(16, window.innerWidth - width - 16)),
    y: Math.min(Math.max(16, rect.y), Math.max(16, window.innerHeight - height - 88)),
  };
};

const REPERTOIRE_LINKS = [
  { to: "/repertoire", label: "directory", icon: BookOpen },
  { to: "/repertoire?rubric=films", label: "films", icon: BookOpen },
  { to: "/repertoire?rubric=series", label: "tv", icon: BookOpen },
  { to: "/repertoire?rubric=series-anime", label: "animeSeries", icon: BookOpen },
  { to: "/repertoire?rubric=films-anime", label: "animeFilms", icon: BookOpen },
];
const navPositions: NavPosition[] = ["top", "right", "bottom", "left"];

const getStoredNavPosition = (): NavPosition => {
  if (typeof window === "undefined") return "top";
  if (localStorage.getItem(NAV_POSITION_DEFAULT_VERSION_KEY) !== NAV_POSITION_DEFAULT_VERSION) {
    localStorage.setItem(NAV_POSITION_KEY, "top");
    localStorage.setItem(NAV_POSITION_DEFAULT_VERSION_KEY, NAV_POSITION_DEFAULT_VERSION);
    return "top";
  }
  const stored = localStorage.getItem(NAV_POSITION_KEY);
  return stored === "left" || stored === "right" || stored === "top" || stored === "top" ? stored : "top";
};

export const Navbar = () => {
  const { locale, setLocale, t } = useLocale();
  const isMobile = useIsMobile();
  const rotatingDestinations = [
    ...DESTINATIONS.map(d => ({ ...d, label: t(d.key) })),
    { to: "/hub-gare", key: "hub", icon: Compass, label: "" },
    { to: "/thematiques", key: "industry", icon: BookOpen, label: pageCopy(locale).industryLabel },
  ];
  const getRotatingDestination = (slotIndex: number, rotationIndex: number) =>
    rotatingDestinations[(slotIndex + rotationIndex) % rotatingDestinations.length];

  const [menuRotationIndex, setMenuRotationIndex] = useState(0);
  const [floatingMenuOpen, setFloatingMenuOpen] = useState(false);
  const [rubricsOpen, setRubricsOpen] = useState(false);
  const [rubricsMinimized, setRubricsMinimized] = useState(false);
  const [rubricsPanel, setRubricsPanel] = useState<PanelRect>(() => {
    if (typeof window === "undefined") return { x: 16, y: 16, width: 620, height: 650 };
    try {
      const stored = JSON.parse(localStorage.getItem(RUBRICS_PANEL_KEY) || "null");
      if (stored && [stored.x, stored.y, stored.width, stored.height].every(Number.isFinite)) return clampPanelRect(stored);
    } catch { /* use default */ }
    return defaultPanelRect();
  });
  const panelGestureRef = useRef<{ mode: "move" | "resize"; edge?: string; startX: number; startY: number; start: PanelRect } | null>(null);
  const [navVisible, setNavVisible] = useState(true);
  const [navFloat, setNavFloat] = useState<NavFloat | null>(loadNavFloat);
  const floatGesture = useRef<{ mode: "move" | "resize"; edge: NavResizeEdge; sx: number; sy: number; start: NavFloat; moved: boolean } | null>(null);
  const gripTapRef = useRef<{ time: number; pointerType: string } | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const startFloat = (mode: "move" | "resize", edge: NavResizeEdge = "se") => (event: ReactPointerEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const rect = headerRef.current?.getBoundingClientRect();
    const startWidth = Math.min(rect?.width ?? 960, window.innerWidth - 8);
    const start = { ...(navFloat ?? { x: rect?.left ?? 4, y: rect?.top ?? 8, width: startWidth }), height: navFloat?.height ?? rect?.height ?? 102 };
    floatGesture.current = { mode, edge, sx: event.clientX, sy: event.clientY, start, moved: false };
  };
  const moveFloat = (event: ReactPointerEvent<HTMLElement>) => {
    const g = floatGesture.current;
    if (!g) return;
    const dx = event.clientX - g.sx;
    const dy = event.clientY - g.sy;
    if (!g.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
    g.moved = true;
    const h = headerRef.current?.getBoundingClientRect().height;
    setNavFloat(g.mode === "move" ? clampNavFloat({ ...g.start, x: g.start.x + dx, y: g.start.y + dy }, h) : resizeNavFloat(g.start, g.edge, dx, dy));
  };
  const endFloat = () => {
    if (!floatGesture.current) return;
    const moved = floatGesture.current.moved;
    floatGesture.current = null;
    if (!moved) return;
    setNavFloat((current) => { saveNavFloat(current); return current; });
  };
  const resetFloat = () => { setNavFloat(null); saveNavFloat(null); };
  const setBarDimension = (dimension: "width" | "height", value: number) => {
    const rect = headerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const next = clampNavFloat({ x: navFloat?.x ?? rect.left, y: navFloat?.y ?? rect.top, width: navFloat?.width ?? rect.width, height: navFloat?.height ?? rect.height, [dimension]: value });
    setNavFloat(next);
    saveNavFloat(next);
  };
  useEffect(() => {
    if (!navFloat) return;
    const fit = () => setNavFloat((c) => (c ? clampNavFloat(c, headerRef.current?.getBoundingClientRect().height) : c));
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [!!navFloat]);
  const [navPosition, setNavPosition] = useState<NavPosition>(getStoredNavPosition);
  const [navPinned, setNavPinned] = useState<boolean>(getStoredNavPinned);
  // Barre inversée (logo de l'autre côté) : réglage local à l'appareil, indépendant des ambiances.
  const [menuMirror, setMenuMirror] = useState<MenuMirror>(() => readMenuMirror());
  useEffect(() => {
    const sync = () => setMenuMirror(readMenuMirror());
    window.addEventListener(MENU_MIRROR_EVENT, sync);
    return () => window.removeEventListener(MENU_MIRROR_EVENT, sync);
  }, []);
  const navPinnedRef = useRef(navPinned);
  useEffect(() => {
    navPinnedRef.current = navPinned;
    localStorage.setItem(NAV_PINNED_KEY, navPinned ? "1" : "0");
    if (navPinned) setNavVisible(true);
  }, [navPinned]);
  const navHoverRef = useRef(false);
  const navCollapseTimerRef = useRef<number | null>(null);

  const clearNavCollapseTimer = useCallback(() => {
    if (navCollapseTimerRef.current !== null) {
      window.clearTimeout(navCollapseTimerRef.current);
      navCollapseTimerRef.current = null;
    }
  }, []);

  const scheduleNavCollapse = useCallback(
    (delay: number) => {
      clearNavCollapseTimer();
      if (window.matchMedia("(max-width: 767px)").matches) {
        setNavVisible(true);
        return;
      }
      navCollapseTimerRef.current = window.setTimeout(() => {
        if (!navPinnedRef.current) setNavVisible(false);
      }, delay);
    },
    [clearNavCollapseTimer],
  );

  const revealNav = useCallback(() => {
    setNavVisible(true);
    scheduleNavCollapse(navHoverRef.current || !prefersHover() ? NAV_IDLE_MS : NAV_HOVER_COLLAPSE_MS);
  }, [scheduleNavCollapse]);

  // Barre inversée : réglage local à l'appareil, indépendant des ambiances et des médias.
  const flipMenuMirror = useCallback(() => {
    saveMenuMirror(readMenuMirror() === "on" ? "off" : "on");
    revealNav();
  }, [revealNav]);

  const onNavPointerEnter = useCallback(() => {
    navHoverRef.current = true;
    if (prefersHover()) {
      clearNavCollapseTimer();
      setNavVisible(true);
    }
  }, [clearNavCollapseTimer]);

  const onNavPointerLeave = useCallback(() => {
    navHoverRef.current = false;
    if (prefersHover()) {
      scheduleNavCollapse(NAV_HOVER_COLLAPSE_MS);
    }
  }, [scheduleNavCollapse]);

  const [positionMenuOpen, setPositionMenuOpen] = useState(false);
  const positionToggleRef = useRef<HTMLButtonElement | null>(null);
  const positionMenuRef = useRef<HTMLDivElement | null>(null);
  const [positionMenuStyle, setPositionMenuStyle] = useState<{ top: number; left: number } | null>(null);

  const navShellRef = useRef<HTMLDivElement | null>(null);
  useMenuGlassCycle(navShellRef);
  const navLinksRef = useRef<HTMLElement | null>(null);

  const selectNavPosition = useCallback(
    (position: NavPosition) => {
      setNavPosition(position);
      setPositionMenuOpen(false);
      revealNav();
    },
    [revealNav],
  );

  useEffect(() => {
    const links = navLinksRef.current;
    const shell = navShellRef.current;
    if (!links || !shell) return;
    const onWheel = (event: WheelEvent) => {
      const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      if (!delta) return;
      if (navPosition === "top" || navPosition === "bottom") {
        const tools = event.target instanceof Element ? event.target.closest<HTMLElement>(".nav-poster-tools") : null;
        const scroller = tools && getComputedStyle(tools).display !== "contents" ? tools : links;
        if (scroller.scrollWidth <= scroller.clientWidth + 1) return;
        scroller.scrollLeft += delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scroller.clientWidth : 1);
      } else {
        if (shell.scrollHeight <= shell.clientHeight + 1) return;
        shell.scrollTop += delta;
      }
      event.preventDefault();
    };
    const target = navPosition === "top" || navPosition === "bottom" ? links : shell;
    shell.addEventListener("wheel", onWheel, { passive: false });
    // Glisser à la souris (le toucher défile nativement) ; un vrai glissé n'ouvre pas le lien.
    const horizontal = navPosition === "top" || navPosition === "bottom";
    let down = false;
    let moved = false;
    let startPos = 0;
    let startScroll = 0;
    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      down = true;
      moved = false;
      startPos = horizontal ? event.clientX : event.clientY;
      startScroll = horizontal ? target.scrollLeft : target.scrollTop;
    };
    const onMove = (event: PointerEvent) => {
      if (!down) return;
      const diff = (horizontal ? event.clientX : event.clientY) - startPos;
      if (Math.abs(diff) > 5) moved = true;
      if (!moved) return;
      if (horizontal) target.scrollLeft = startScroll - diff;
      else target.scrollTop = startScroll - diff;
      target.style.cursor = "grabbing";
    };
    const onUp = () => {
      down = false;
      target.style.cursor = "";
    };
    const onClick = (event: MouseEvent) => {
      if (moved) {
        event.preventDefault();
        event.stopPropagation();
        moved = false;
      }
    };
    const onDragStart = (event: DragEvent) => event.preventDefault();
    target.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    target.addEventListener("click", onClick, true);
    target.addEventListener("dragstart", onDragStart);
    return () => {
      shell.removeEventListener("wheel", onWheel);
      target.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      target.removeEventListener("click", onClick, true);
      target.removeEventListener("dragstart", onDragStart);
    };
  }, [navPosition]);

  useEffect(() => {
    const el = navShellRef.current;
    if (!el) return;
    if (navPosition !== "top" && navPosition !== "bottom") {
      el.scrollLeft = 0;
      el.scrollTop = 0;
      const onScroll = () => {
        if (el.scrollLeft !== 0) el.scrollLeft = 0;
      };
      el.addEventListener("scroll", onScroll, { passive: true });
      return () => el.removeEventListener("scroll", onScroll);
    }
  }, [navPosition]);

  const updatePositionMenuStyle = useCallback(() => {
    const rect = positionToggleRef.current?.getBoundingClientRect();
    if (!rect) return;
    const menuWidth = 190;
    const menuHeight = 280;
    if (navPosition === "top") {
      setPositionMenuStyle({
        top: Math.min(rect.bottom + 8, window.innerHeight - menuHeight - 8),
        left: Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)),
      });
    } else if (navPosition === "bottom") {
      setPositionMenuStyle({
        top: Math.max(8, rect.top - menuHeight - 24),
        left: Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)),
      });
    } else if (navPosition === "right") {
      setPositionMenuStyle({
        top: Math.max(8, Math.min(rect.top, window.innerHeight - menuHeight - 8)),
        left: Math.max(8, rect.left - menuWidth - 8),
      });
    } else {
      setPositionMenuStyle({
        top: Math.max(8, Math.min(rect.top, window.innerHeight - menuHeight - 8)),
        left: Math.min(rect.right + 8, window.innerWidth - menuWidth - 8),
      });
    }
  }, [navPosition]);

  useEffect(() => {
    if (!positionMenuOpen) return;
    updatePositionMenuStyle();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (positionToggleRef.current?.contains(target)) return;
      if (positionMenuRef.current?.contains(target)) return;
      setPositionMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPositionMenuOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", updatePositionMenuStyle);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", updatePositionMenuStyle);
    };
  }, [positionMenuOpen, updatePositionMenuStyle]);

  useEffect(() => {
    const onToggle = () => setFloatingMenuOpen((v) => !v);
    window.addEventListener("lovanet:toggle-suggestions", onToggle);
    return () => window.removeEventListener("lovanet:toggle-suggestions", onToggle);
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("lovanet:suggestions-state", { detail: { open: floatingMenuOpen } }));
  }, [floatingMenuOpen]);

  useEffect(() => {
    localStorage.setItem(NAV_POSITION_KEY, navPosition);
  }, [navPosition]);

  useEffect(() => {
    try { localStorage.setItem(RUBRICS_PANEL_KEY, JSON.stringify(rubricsPanel)); } catch { /* browser storage unavailable */ }
  }, [rubricsPanel]);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const gesture = panelGestureRef.current;
      if (!gesture) return;
      const dx = event.clientX - gesture.startX;
      const dy = event.clientY - gesture.startY;
      if (gesture.mode === "move") {
        setRubricsPanel(clampPanelRect({ ...gesture.start, x: gesture.start.x + dx, y: gesture.start.y + dy }));
        return;
      }
      const edge = gesture.edge || "";
      const next = { ...gesture.start };
      if (edge.includes("e")) next.width = gesture.start.width + dx;
      if (edge.includes("s")) next.height = gesture.start.height + dy;
      if (edge.includes("w")) { next.x = gesture.start.x + dx; next.width = gesture.start.width - dx; }
      if (edge.includes("n")) { next.y = gesture.start.y + dy; next.height = gesture.start.height - dy; }
      setRubricsPanel(clampPanelRect(next));
    };
    const onUp = () => { panelGestureRef.current = null; document.body.classList.remove("is-resizing-rubrics"); };
    const onResize = () => setRubricsPanel((current) => clampPanelRect(current));
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    if (rubricsOpen) { setRubricsMinimized(false); setRubricsPanel(defaultPanelRect()); }
  }, [rubricsOpen]);

  const startPanelGesture = (event: ReactPointerEvent, mode: "move" | "resize", edge?: string) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    panelGestureRef.current = { mode, edge, startX: event.clientX, startY: event.clientY, start: rubricsPanel };
    document.body.classList.add("is-resizing-rubrics");
  };

  useEffect(() => {
    const activityEvents: Array<keyof WindowEventMap> = ["pointerdown", "keydown", "scroll", "touchstart", "wheel"];
    activityEvents.forEach((eventName) => window.addEventListener(eventName, revealNav, { passive: true }));
    revealNav();
    return () => {
      activityEvents.forEach((eventName) => window.removeEventListener(eventName, revealNav));
      clearNavCollapseTimer();
    };
  }, [revealNav, clearNavCollapseTimer]);

  const { count } = useCart();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isActivePath = (to: string) => (to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`));
  const PositionIcon = navPosition === "top" ? PanelTop : navPosition === "bottom" ? PanelBottom : navPosition === "right" ? PanelRight : PanelLeft;
  const RevealIcon = navPosition === "top" ? ChevronDown : navPosition === "bottom" ? ChevronUp : navPosition === "right" ? ChevronLeft : ChevronRight;
  const nextNavPositionLabel = menuText(locale, "layout");

  const rotatingNavItems = Array.from({ length: desktopSlotCount }, (_, index) => getRotatingDestination(index, menuRotationIndex));
  // Barre inversée : les rubriques sont rendues dans l'autre sens (le conteneur de défilement garde son comportement).
  const displayedNavItems = menuMirror === "on" ? [...rotatingNavItems].reverse() : rotatingNavItems;
  const rotatingCta = getRotatingDestination(desktopSlotCount, menuRotationIndex);
  const CtaIcon = rotatingCta.icon;
  useEffect(() => {
    if (window.matchMedia("(max-width: 767px)").matches || document.hidden) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setMenuRotationIndex((value) => (value + 1) % rotatingDestinations.length);
    }, menuRotationIntervalMs);
    return () => window.clearInterval(id);
  }, [rotatingDestinations.length]);

  useEffect(() => {
    revealNav();
  }, [pathname, revealNav]);

  const renderLogo = () => (
    <Link
      to="/"
      className="group inline-flex min-h-[52px] items-center rounded-full p-0.5"
      aria-label={`Central 20158 — ${t("central")}`}
      data-testid="header-home-logo-link"
    >
      <span className="nav-logo-pin relative inline-flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl p-1 sm:h-14 sm:w-14">
        <img
          src={siteLogoAsset.url}
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = "/central-app-512-v31.png";
          }}
          alt="Central 20158"
          width={48}
          height={48}
          data-protected-media
          data-testid="menu-logo-image"
          className="relative z-10 h-full w-auto max-w-full object-contain object-center"
        />
        <span className="nav-logo-pin-gloss" aria-hidden="true" />
      </span>
    </Link>
  );

  return (
    <>
      <button
        type="button"
        onClick={revealNav}
        onPointerEnter={() => {
          navHoverRef.current = true;
          onNavPointerEnter();
        }}
        onPointerLeave={() => {
          navHoverRef.current = false;
          onNavPointerLeave();
        }}
        className={cn("nav-auto-reveal-trigger", navVisible && "nav-auto-reveal-trigger--hidden")}
        data-nav-position={navPosition}
        aria-label={menuText(locale, "showNavigation")}
        aria-hidden={navVisible}
        data-testid="nav-auto-reveal-trigger"
      >
        <RevealIcon className="h-5 w-5" />
      </button>

      <header data-nosnippet ref={headerRef}
        className={cn("site-navbar fixed z-50 px-2 pt-2 sm:px-3 lg:px-4", !navVisible && !navFloat && "site-navbar--idle-hidden")}
        data-nav-position={navFloat ? "top" : navPosition}
        data-nav-free={navFloat ? "true" : undefined}
        style={navFloat ? { left: navFloat.x, top: navFloat.y, width: navFloat.width, right: "auto", bottom: "auto", "--nav-float-x": `${navFloat.x}px`, "--nav-float-y": `${navFloat.y}px`, "--nav-float-width": `${navFloat.width}px`, "--nav-float-height": `${navFloat.height ?? 70}px`, "--nav-poster-height": `${Math.max(50, (navFloat.height ?? 114) - 38)}px` } as React.CSSProperties : undefined}
        data-nav-visible={navVisible || navFloat ? "true" : "false"}
        onPointerEnter={onNavPointerEnter}
        onPointerLeave={onNavPointerLeave}
        onFocusCapture={clearNavCollapseTimer}
        onBlurCapture={() => {
          if (prefersHover() && !navHoverRef.current) {
            scheduleNavCollapse(NAV_HOVER_COLLAPSE_MS);
          }
        }}
      >
        <div className="mx-auto w-full max-w-[95vw] sm:max-w-[98vw] lg:max-w-[1600px] xl:max-w-[1800px] 2xl:max-w-[1920px]">
          <div className="relative">
            <Button
              variant="ghost" size="icon"
              className="nav-float-grip"
              data-tr-force aria-label={menuText(locale, "mirror")}
              title={menuText(locale, "mirror")}
              data-testid="nav-float-grip"
              data-no-glass
              onPointerDown={startFloat("move")}
              onPointerMove={moveFloat}
              onPointerUp={(event) => {
                const moved = floatGesture.current?.moved;
                endFloat();
                if (moved) { gripTapRef.current = null; return; }
                const previous = gripTapRef.current;
                const tap = advanceMirrorTap(previous?.pointerType === event.pointerType ? previous.time : null, event.timeStamp);
                gripTapRef.current = tap.lastTap === null ? null : { time: tap.lastTap, pointerType: event.pointerType };
                if (tap.double) flipMenuMirror();
              }}
              onPointerCancel={() => { gripTapRef.current = null; endFloat(); }}
            ><GripHorizontal className="h-4 w-4" aria-hidden="true" /></Button>
            {(["n", "s", "e", "w", "ne", "nw", "se", "sw"] as NavResizeEdge[]).map(edge => (
              <div
                key={edge}
                role="separator"
                aria-orientation={edge === "n" || edge === "s" ? "horizontal" : "vertical"}
                aria-label="Redimensionner la barre de menu"
                className={`nav-float-resize nav-float-resize-${edge}`}
                data-testid={`nav-float-resize-${edge}`}
                onPointerDown={startFloat("resize", edge)}
                onPointerMove={moveFloat}
                onPointerUp={endFloat}
                onPointerCancel={endFloat}
              />
            ))}
            <div ref={navShellRef} className="nav-theme-shell nav-bar-shell flex min-h-[56px] items-center gap-2 rounded-[1.35rem] px-3 py-2 sm:min-h-[64px] sm:px-4 lg:px-5 xl:px-6">
              <span className="nav-cloud nav-cloud-1" aria-hidden="true" />
              <span className="nav-cloud nav-cloud-2" aria-hidden="true" />
              <span className="nav-cloud nav-cloud-3" aria-hidden="true" />
              <div className="flex items-center gap-2">
                {renderLogo()}
              </div>
              <Button variant="ghost" size="icon" className="nav-theme-chip nav-rubrics-trigger" aria-label={menuText(locale, "menu")} title={menuText(locale, "menu")} data-testid="nav-all-rubrics" onClick={() => setRubricsOpen(true)}>
                <LayoutGrid className="h-6 w-6" />
              </Button>
              <div className="nav-top-only nav-suggestions-zone flex min-w-0 flex-1 items-center gap-2">
                <NavSuggestionsBar />
              </div>
              <nav ref={navLinksRef} className="nav-primary-links mx-auto hidden flex-1 items-center justify-center gap-1 md:flex">
                {displayedNavItems.map((item, index) => {
                  const active = isActivePath(item.to);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={`desktop-rotating-nav-${index}`}
                      to={item.to}
                      title={item.label || rubricAriaName(item)}
                      className={cn(
                        "group nav-theme-chip nav-3d inline-flex shrink-0 min-h-[44px] items-center gap-2 rounded-full px-3 py-2 text-sm font-medium lg:px-3 xl:px-4",
                        active && "nav-theme-chip-active",
                      )}
                      style={{ perspective: "600px" }}
                    >
                      <motion.div
                        whileHover={{ rotateY: 360, rotateX: 10, scale: 1.25 }}
                        transition={{ type: "spring", stiffness: 200, damping: 10 }}
                        className="flex items-center justify-center origin-center drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]"
                        style={{ transformStyle: "preserve-3d" }}
                      >
                        <Icon className="h-4 w-4 text-white group-hover:text-fuchsia-300 transition-colors" />
                      </motion.div>
                      {item.label ? (
                        <span
                          key={`desktop-label-${index}`}
                          className="nav-rubric-label inline-block whitespace-nowrap text-xs font-semibold"
                          style={{ color: DESTINATION_COLORS[item.to] ?? FALLBACK_RUBRIC_COLOR }}
                        >
                          {item.label}
                        </span>
                      ) : (
                        <span className="sr-only">{rubricAriaName(item)}</span>
                      )}
                    </Link>
                  );
                })}
              </nav>
              <div className="nav-secondary-links ml-auto hidden items-center gap-2 md:flex">
                <button
                  type="button"
                  onClick={() => navigate(rotatingCta.to)}
                  aria-label={rubricAriaName(rotatingCta)}
                  className="nav-theme-chip nav-theme-chip-active inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold"
                >
                  <span
                    key="desktop-cta"
                    className="nav-rubric-label inline-flex items-center gap-2 text-xs font-semibold"
                    style={{ color: DESTINATION_COLORS[rotatingCta.to] ?? FALLBACK_RUBRIC_COLOR }}
                  >
                    {rotatingCta.label || <CtaIcon className="h-4 w-4" aria-hidden="true" />}
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </button>
              </div>
              <div className="nav-poster-tools">
              <HelpBubble label={menuText(locale, "profile")} hint={t("favorites")}>
                <UserProfileWidget />
              </HelpBubble>
              <label className="nav-theme-chip relative inline-flex h-11 min-w-14 shrink-0 items-center justify-center gap-1 rounded-full px-2" title={t("language")}>
                <Languages className="h-4 w-4" aria-hidden="true" />
                <span className="text-[10px] font-bold">{UI_LANGUAGES.find((item) => item.code === locale)?.short}</span>
                <select value={locale} onChange={(event) => setLocale(event.target.value as typeof locale)} className="absolute inset-0 cursor-pointer opacity-0" aria-label={t("language")} data-testid="navbar-language-select">
                  {UI_LANGUAGES.map((language) => <option key={language.code} value={language.code}>{language.label}</option>)}
                </select>
              </label>
              <div className="nav-ambience-tools flex shrink-0 gap-2 items-center">
                <HelpBubble label={menuText(locale, "appearance")} hint={menuText(locale, "appearance")}>
                  <ThemeSwitcher />
                </HelpBubble>
              </div>
              <HelpBubble
                label={menuText(locale, "backgroundMedia")}
                hint={menuText(locale, "backgroundMedia")}
                autoShowKey="background-video"
                autoShowDelayMs={4200}
              >
                <BackgroundVideoPicker />
              </HelpBubble>
              <div className="nav-desktop-tools hidden xl:flex gap-2 items-center">
                <HelpBubble label={menuText(locale, "siteMode")} hint={menuText(locale, "siteMode")}>
                  <SiteModePicker />
                </HelpBubble>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to="/magasin"
                  onClick={() => { if (pathname.replace(/\/$/, "").endsWith("/magasin")) window.scrollTo({ top: 0, behavior: "smooth" }); }}
                  data-testid="menu-cart-link"
                  className="group relative flex h-11 w-11 items-center justify-center rounded-full border border-cyan-100/45 bg-gradient-to-br from-white/25 via-white/10 to-slate-950/45 shadow-[inset_0_1px_0_rgba(255,255,255,.55),0_8px_22px_rgba(0,0,0,.32)] backdrop-blur-md transition-all hover:border-cyan-100/80 hover:bg-white/20 hover:shadow-[0_0_20px_rgba(103,232,249,.35),inset_0_1px_0_rgba(255,255,255,.6)]"
                  aria-label={t("cart")}
                >
                  <ShoppingBag className="h-5 w-5 text-cyan-50 drop-shadow-[0_1px_5px_rgba(103,232,249,.75)] transition-transform group-hover:scale-110" />
                  {count > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border border-white/80 bg-gradient-to-br from-cyan-300 to-sky-600 text-[10px] font-bold text-slate-950 shadow-[0_2px_9px_rgba(0,0,0,.5)] ring-2 ring-slate-950/80">
                      {count}
                    </span>
                  )}
                </Link>
                <div className="relative nav-position-control">
                  <button
                    ref={positionToggleRef}
                    type="button"
                    onClick={() => setPositionMenuOpen(!positionMenuOpen)}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 shadow-inner transition-all hover:bg-white/10"
                    aria-label={nextNavPositionLabel}
                  >
                    <PositionIcon className="h-5 w-5 text-white" />
                  </button>
                  {positionMenuOpen && positionMenuStyle && createPortal(
                    <div
                      ref={positionMenuRef}
                      className="glass3d-panel fixed z-[100] w-[190px] overflow-hidden rounded-2xl border border-white/25 bg-black/60 shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200"
                      style={{ top: positionMenuStyle.top, left: positionMenuStyle.left }}
                    >
                      <div className="flex flex-col p-2">
                        <div className="mb-2 px-3 py-1.5 border-b border-white/10">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-white/50">{nextNavPositionLabel}</span>
                        </div>
                        {(["top", "right", "bottom", "left"] as NavPosition[]).map((pos) => {
                          const Icon = pos === "top" ? PanelTop : pos === "bottom" ? PanelBottom : pos === "right" ? PanelRight : PanelLeft;
                          const labels = { top: menuText(locale, "top"), bottom: menuText(locale, "bottom"), left: menuText(locale, "left"), right: menuText(locale, "right") };
                          return (
                            <button
                              key={pos}
                              onClick={() => selectNavPosition(pos)}
                              className={cn(
                                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all hover:bg-white/10",
                                navPosition === pos ? "bg-white/15 text-white" : "text-white/60 hover:text-white"
                              )}
                            >
                              <Icon className="h-4 w-4" />
                              <span>{labels[pos]}</span>
                            </button>
                          );
                        })}
                        <div className="mt-2 border-t border-white/10 pt-2">
                          <button
                            onClick={() => setNavPinned(!navPinned)}
                            className={cn(
                              "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all hover:bg-white/10",
                              navPinned ? "text-fuchsia-400" : "text-white/60"
                            )}
                          >
                            {navPinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                            <span>{navPinned ? menuText(locale, "unpin") : menuText(locale, "pin")}</span>
                          </button>
                        </div>
                        <div className="mt-2 border-t border-white/10 pt-2">
                          <button
                            onClick={flipMenuMirror}
                            aria-pressed={menuMirror === "on"}
                            data-testid="nav-mirror-toggle"
                            className={cn(
                              "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all hover:bg-white/10",
                              menuMirror === "on" ? "text-cyan-300" : "text-white/60"
                            )}
                          >
                            <FlipHorizontal2 className="h-4 w-4" />
                            <span>{menuMirror === "on" ? menuText(locale, "mirrorOn") : menuText(locale, "mirrorOff")}</span>
                          </button>
                        </div>
                      </div>
                    </div>,
                    document.body
                  )}
                </div>
              </div>
              </div>
            </div>
          </div>
        </div>
      </header>
      <Dialog open={rubricsOpen} onOpenChange={setRubricsOpen}>
        <DialogContent
          className={cn("rubrics-dialog glass-clear-panel", rubricsMinimized && "is-minimized")}
          aria-describedby={undefined}
          closeLabel={catalogText(locale, "close")}
          plainClose
          style={{ left: rubricsPanel.x, top: rubricsPanel.y, width: rubricsPanel.width, height: rubricsMinimized ? 72 : rubricsPanel.height, maxWidth: "none", transform: "none" }}
          data-testid="rubrics-movable-panel"
        >
          <div className="rubrics-panel-toolbar" title={menuText(locale, "movePanel")} data-testid="rubrics-panel-drag" onPointerDown={(event) => startPanelGesture(event, "move")}>
            <DialogTitle className="sr-only">{menuText(locale, "menu")}</DialogTitle>
            <span className="rubrics-panel-grip" aria-hidden="true" />
          </div>
          <div className="rubrics-panel-external-controls">
            <Button type="button" variant="ghost" size="icon" className="capture-pill" data-testid="rubrics-panel-minimize" aria-label={rubricsMinimized ? menuText(locale, "maximizePanel") : menuText(locale, "minimizePanel")} title={rubricsMinimized ? menuText(locale, "maximizePanel") : menuText(locale, "minimizePanel")} onPointerDown={(event) => event.stopPropagation()} onClick={() => setRubricsMinimized((value) => !value)}>
              {rubricsMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
            </Button>
            <Button type="button" variant="ghost" size="icon" className="capture-pill" data-testid="rubrics-panel-default" aria-label={menuText(locale, "restorePanel")} title={menuText(locale, "restorePanel")} onPointerDown={(event) => event.stopPropagation()} onClick={() => { setRubricsMinimized(false); setRubricsPanel(defaultPanelRect()); }}>
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
          <div className="rubrics-panel-body">
          <Rubrics3DCarousel items={[...rotatingDestinations, ...REPERTOIRE_LINKS.map((l) => ({ ...l, label: menuText(locale, l.label as "films") }))]} onPick={() => setRubricsOpen(false)} isActive={isActivePath} />
          <div className="rubrics-panel-settings">
          {isMobile && <>
            <div className="mobile-menu-quick-tools" aria-label={menuText(locale, "menu")}>
              <ThemeSwitcher />
              <BackgroundVideoPicker />
              <SiteModePicker />
              <Button asChild variant="ghost" size="icon" className="capture-pill" title={menuText(locale, "profile")}><Link to="/connexion" aria-label={menuText(locale, "profile")} onClick={() => setRubricsOpen(false)}><UserRound className="h-5 w-5" /></Link></Button>
            </div>
            <div className="mobile-menu-dimensions" role="group" aria-label={menuText(locale, "resizeBar")}>
              <label>{menuText(locale, "width")}<Slider aria-label={menuText(locale, "width")} value={[navFloat?.width ?? window.innerWidth - 8]} min={Math.min(240, window.innerWidth - 8)} max={window.innerWidth - 8} step={1} onValueChange={([value]) => { if (value !== undefined) setBarDimension("width", value); }} /></label>
              <label>{menuText(locale, "height")}<Slider aria-label={menuText(locale, "height")} value={[navFloat?.height ?? 70]} min={64} max={200} step={1} onValueChange={([value]) => { if (value !== undefined) setBarDimension("height", value); }} /></label>
              <Button type="button" variant="ghost" size="icon" className="capture-pill" title={menuText(locale, "restorePanel")} aria-label={menuText(locale, "restorePanel")} data-testid="mobile-menu-size-reset" onClick={resetFloat}><RotateCcw className="h-4 w-4" /></Button>
            </div>
          </>}
          <nav className="rubrics-grid hidden" aria-label={t("categories")}>
            {rotatingDestinations.map((item) => {
              const Icon = item.icon;
              return <Button key={item.to} asChild variant="outline" className="capture-pill gap-3" onClick={() => setRubricsOpen(false)}>
                <Link to={item.to} aria-current={isActivePath(item.to) ? "page" : undefined}><Icon aria-hidden="true" />{item.label ? <span>{item.label}</span> : <span className="sr-only">{rubricAriaName(item)}</span>}</Link>
              </Button>;
            })}
          </nav>
          <div className="rubrics-orient" role="group" aria-label={menuText(locale, "position")}>
            <span className="text-xs uppercase tracking-[0.14em]">{menuText(locale, "menu")}</span>
            {(["top", "bottom", "left", "right"] as NavPosition[]).map((pos) => (
              <Button key={pos} type="button" variant="ghost" className="capture-pill" aria-current={navPosition === pos ? "page" : undefined} onClick={() => selectNavPosition(pos)}>
                <span className="capture-pill-text">{menuText(locale, pos)}</span>
              </Button>
            ))}
            <MenuFinishControl />
            <Button
              type="button"
              variant="ghost"
              className="capture-pill"
              aria-pressed={menuMirror === "on"}
              aria-label={menuText(locale, "mirror")}
              title={menuText(locale, "mirror")}
              data-testid="menu-mirror-toggle"
              onClick={flipMenuMirror}
            >
              <FlipHorizontal2 className="h-4 w-4" />
              <span className="capture-pill-text">{menuMirror === "on" ? menuText(locale, "mirrorOn") : menuText(locale, "mirrorOff")}</span>
            </Button>
          </div>
          <MediaPreferenceControls />
          <label className="flex items-center gap-3 text-sm"><Languages className="h-5 w-5" />{t("language")}
            <select value={locale} onChange={(event) => setLocale(event.target.value as typeof locale)} aria-label={t("language")} className="language-select-glass min-h-12 min-w-0 flex-1 rounded-md border px-2">
              {UI_LANGUAGES.map((language) => <option key={language.code} value={language.code}>{language.label}</option>)}
            </select>
          </label>
          </div>
          </div>
          {["ne", "e", "se", "s", "sw", "w", "nw"].map((edge) => <span key={edge} className={`rubrics-resize-handle rubrics-resize-${edge}`} data-testid={`rubrics-resize-${edge}`} aria-hidden="true" onPointerDown={(event) => startPanelGesture(event, "resize", edge)} />)}
        </DialogContent>
      </Dialog>
      <MobileNavFloater isOpen={floatingMenuOpen} onToggle={() => setFloatingMenuOpen((open) => !open)} />
    </>
  );
};
