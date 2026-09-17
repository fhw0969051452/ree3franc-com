import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronRight,
  Compass,
  Film,
  Home,
  Mail,
  Menu,
  Minimize2,
  Maximize2,
  Play,
  ScrollText,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  X,
  Trophy,
  Flame,
  Zap,
  Bot,
  Rows3,
  GalleryHorizontal,
  PanelLeft,
  PanelRight,
  PanelTop,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useCart } from "@/context/CartContext";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { LogIn, LogOut, User } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import GoogleTranslate from "@/components/GoogleTranslate";
import { UserProfileWidget } from "@/components/UserProfileWidget";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { MobileNavFloater } from "@/components/MobileNavFloater";
import { NavSuggestionsBar } from "@/components/NavSuggestionsBar";
import QuickNavCarousel, { OPEN_QUICKNAV_EVENT, TOGGLE_QUICKNAV_EVENT } from "@/components/QuickNavCarousel";
import DragScroller from "@/components/DragScroller";
import MobileMenuMiniWindow from "@/components/MobileMenuMiniWindow";
const navTestIds: Record<string, string> = {
  "/": "navbar-home-link",
  "/moments": "navbar-anime-moments-link",
  "/monde": "navbar-discover-link",
  "/magasin": "navbar-shop-link",
  "/actus": "navbar-news-link",
};

const rotatingDestinations = [
  { to: "/", label: "Accueil", icon: Home },
  { to: "/moments", label: "Moments Anime", icon: Film },
  { to: "/cinema", label: "Cinéma", icon: Play },
  { to: "/prochainement", label: "Prochainement", icon: Play },
  { to: "/selection", label: "Sélection", icon: Film },
  { to: "/studio-ia", label: "Studio IA", icon: Bot },
  { to: "/monde", label: "Monde", icon: Compass },
  { to: "/actus", label: "Actus", icon: Sparkles },
  { to: "/magasin", label: "Magasin", icon: ShoppingBag },
  { to: "/nous-ecrire", label: "Nous écrire", icon: Mail },
  { to: "/podium", label: "Podium", icon: Trophy },
];

const desktopSlotCount = 10;
const menuRotationIntervalMs = 10000;
const NAV_IDLE_MS = 60000;
const NAV_POSITION_KEY = "lovanet.nav.position";

type NavPosition = "top" | "left" | "right";

const navPositions: NavPosition[] = ["top", "right", "left"];

const getStoredNavPosition = (): NavPosition => {
  if (typeof window === "undefined") return "top";
  const stored = localStorage.getItem(NAV_POSITION_KEY);
  return stored === "left" || stored === "right" || stored === "top" ? stored : "top";
};

const getNextNavPosition = (position: NavPosition) => {
  const index = navPositions.indexOf(position);
  return navPositions[(index + 1) % navPositions.length];
};

const getRotatingDestination = (slotIndex: number, rotationIndex: number) =>
  rotatingDestinations[(slotIndex + rotationIndex) % rotatingDestinations.length];

type MegaItem = { to: string; label: string; icon: typeof Home; iconOnly?: boolean };

const megaSections: MegaItem[] = [
  { to: "/", label: "Accueil", icon: Home },
  { to: "/moments", label: "Moments Anime", icon: Film },
  { to: "/cinema", label: "Cinéma", icon: Play },
  { to: "/prochainement", label: "Animés prochainement", icon: Play },
  { to: "/selection", label: "Sélection Anime", icon: Film },
  { to: "/studio-ia", label: "AI", icon: Bot },
  { to: "/magasin", label: "Magasin", icon: ShoppingBag },
  { to: "/monde", label: "Monde ree3franc", icon: Compass },
  { to: "/actus", label: "Actus", icon: Sparkles },
  { to: "/profil", label: "Profil", icon: User },
  { to: "/nous-ecrire", label: "Nous écrire", icon: Mail },
  { to: "/legals", label: "Mentions légales", icon: ScrollText },
  { to: "/podium", label: "Podium", icon: Trophy, iconOnly: true },

];

const mobileGroups = [
  {
    id: "priority",
    label: "Accès Rapide",
    items: megaSections.filter((item) => ["/cinema", "/selection", "/prochainement", "/magasin", "/studio-ia"].includes(item.to)),
    color: "text-amber-400",
    gradient: "from-amber-500/20 to-orange-600/20",
    border: "border-amber-500/50",
  },
  {
    id: "watch",
    label: "Vidéos & Plateformes",
    items: megaSections.filter((item) => ["/cinema", "/moments"].includes(item.to)),
    color: "text-purple-400",
    gradient: "from-purple-500/20 to-pink-600/20",
    border: "border-purple-500/30",
  },
  {
    id: "explore",
    label: "Explorer & Plus",
    items: megaSections.filter((item) => ["/", "/monde", "/actus", "/podium", "/profil", "/nous-ecrire", "/legals"].includes(item.to)),
    color: "text-sky-400",
    gradient: "from-sky-500/20 to-blue-600/20",
    border: "border-sky-500/30",
  },
];

const ytThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/** Miniature de contenu associée à chaque page (affichée à côté du bouton). */
const ROUTE_THUMBS: Record<string, string> = {
  "/": ytThumb("bGFUthZjGd4"),
  "/moments": ytThumb("5Fr9M1GBDBo"),
  "/cinema": ytThumb("S0BmS2xG8tg"),
  "/prochainement": ytThumb("i0Pz8tmOy8o"),
  "/selection": ytThumb("E6X7VsKuMsM"),
  "/studio-ia": ytThumb("5Fr9M1GBDBo"),
  "/magasin": "/products/am-004.svg",
  "/monde": ytThumb("DtEDLCrliHs"),
  "/actus": ytThumb("S0BmS2xG8tg"),
  "/profil": "/products/am-012.svg",
  "/nous-ecrire": "/products/am-020.svg",
  "/legals": "/products/am-030.svg",
  "/podium": "/products/am-008.svg",
};

export const Navbar = () => {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("lovanet.mnav.minimized") === "1";
  });
  const [mobileLayout, setMobileLayout] = useState<"carousel" | "list">(() => {
    if (typeof window === "undefined") return "carousel";
    return localStorage.getItem("lovanet.mnav.layout") === "list" ? "list" : "carousel";
  });
  const [menuRotationIndex, setMenuRotationIndex] = useState(0);
  const [floatingMenuOpen, setFloatingMenuOpen] = useState(false);
  const [navVisible, setNavVisible] = useState(true);
  const [navPosition, setNavPosition] = useState<NavPosition>(getStoredNavPosition);
  const navIdleTimerRef = useRef<number | null>(null);

  const revealNav = useCallback(() => {
    setNavVisible(true);
    if (navIdleTimerRef.current !== null) {
      window.clearTimeout(navIdleTimerRef.current);
    }
    navIdleTimerRef.current = window.setTimeout(() => setNavVisible(false), NAV_IDLE_MS);
  }, []);

  const cycleNavPosition = useCallback(() => {
    setNavPosition((position) => getNextNavPosition(position));
    revealNav();
  }, [revealNav]);

  useEffect(() => {
    const onToggle = () => setFloatingMenuOpen((v) => !v);
    window.addEventListener("lovanet:toggle-suggestions", onToggle);
    return () => window.removeEventListener("lovanet:toggle-suggestions", onToggle);
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("lovanet:suggestions-state", { detail: { open: floatingMenuOpen } }));
  }, [floatingMenuOpen]);

  useEffect(() => {
    const openFull = () => { setMinimized(false); setOpen(true); };
    window.addEventListener("lovanet:open-mobile-menu", openFull);
    return () => window.removeEventListener("lovanet:open-mobile-menu", openFull);
  }, []);

  useEffect(() => {
    localStorage.setItem("lovanet.mnav.minimized", minimized ? "1" : "0");
  }, [minimized]);
  useEffect(() => {
    localStorage.setItem("lovanet.mnav.layout", mobileLayout);
  }, [mobileLayout]);
  useEffect(() => {
    localStorage.setItem(NAV_POSITION_KEY, navPosition);
  }, [navPosition]);

  useEffect(() => {
    const activityEvents: Array<keyof WindowEventMap> = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"];
    activityEvents.forEach((eventName) => window.addEventListener(eventName, revealNav, { passive: true }));
    revealNav();
    return () => {
      activityEvents.forEach((eventName) => window.removeEventListener(eventName, revealNav));
      if (navIdleTimerRef.current !== null) {
        window.clearTimeout(navIdleTimerRef.current);
      }
    };
  }, [revealNav]);

  const mobileMinimize = () => { setOpen(false); setMinimized(true); };
  const mobileExpand = () => { setMinimized(false); setOpen(true); };
  const { count, setOpen: setCartOpen } = useCart();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isActivePath = (to: string) => (to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`));
  const PositionIcon = navPosition === "top" ? PanelRight : navPosition === "right" ? PanelLeft : PanelTop;
  const nextNavPositionLabel = navPosition === "top" ? "Mettre le menu à droite" : navPosition === "right" ? "Mettre le menu à gauche" : "Remettre le menu en haut";

  const rotatingNavItems = Array.from({ length: desktopSlotCount }, (_, index) => getRotatingDestination(index, menuRotationIndex));
  const rotatingCta = getRotatingDestination(desktopSlotCount, menuRotationIndex);
  const quickActions = useMemo(() => {
    const seen = new Set<string>();
    return [rotatingCta, ...rotatingNavItems]
      .filter((item) => {
        if (seen.has(item.to)) return false;
        seen.add(item.to);
        return true;
      })
      .slice(0, 4);
  }, [rotatingCta, rotatingNavItems]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setMenuRotationIndex((value) => (value + 1) % rotatingDestinations.length);
    }, menuRotationIntervalMs);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    revealNav();
  }, [pathname, revealNav]);

  const renderLogo = () => (
    <Link
      to="/"
      className="group inline-flex min-h-[52px] items-center rounded-full p-0.5"
      aria-label="ree3franc — Accueil"
      data-testid="header-home-logo-link"
      onClick={() => setOpen(false)}
    >
      <span
        className="nav-logo-pin relative inline-flex h-11 w-11 items-center justify-center rounded-full p-[3px] sm:h-12 sm:w-12"
      >
        <img
          src="/lovanet-logo-round.png?v=21"
          alt="ree3franc"
          className="relative z-10 h-full w-full rounded-full object-cover object-center"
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
        className={cn("nav-auto-reveal-trigger", navVisible && "nav-auto-reveal-trigger--hidden")}
        data-nav-position={navPosition}
        aria-label="Afficher la navigation"
        aria-hidden={navVisible}
        data-testid="nav-auto-reveal-trigger"
      >
        <Menu className="h-5 w-5" />
      </button>

      <header
        className={cn("site-navbar fixed z-50 px-2 pt-2 sm:px-3 lg:px-4", !navVisible && "site-navbar--idle-hidden")}
        data-nav-position={navPosition}
        data-nav-visible={navVisible ? "true" : "false"}
        data-testid="site-navbar"
      >
        <div className="mx-auto w-full max-w-[95vw] sm:max-w-[98vw] lg:max-w-[1600px] xl:max-w-[1800px] 2xl:max-w-[1920px]">
          <div className="relative">
            <div className="nav-theme-shell nav-bar-shell flex min-h-[56px] items-center gap-2 rounded-[1.35rem] px-3 py-2 sm:min-h-[64px] sm:px-4 lg:px-5 xl:px-6">

              <span className="nav-cloud nav-cloud-1" aria-hidden="true" />
              <span className="nav-cloud nav-cloud-2" aria-hidden="true" />
              <span className="nav-cloud nav-cloud-3" aria-hidden="true" />
              <div className="flex items-center gap-2">
                {renderLogo()}
              </div>

              <div className="nav-top-only nav-suggestions-zone flex min-w-0 flex-1 items-center gap-2">
                <NavSuggestionsBar />
                <QuickNavCarousel />
              </div>



              <nav className="nav-primary-links mx-auto hidden flex-1 items-center justify-center gap-1 overflow-visible md:flex">
                {rotatingNavItems.map((item, index) => {
                  const active = isActivePath(item.to);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={`desktop-rotating-nav-${index}-${item.to}`}
                      to={item.to}
                      data-testid={`navbar-rotating-link-${index + 1}`}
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
                      <span key={`desktop-label-${index}-${item.to}-${menuRotationIndex}`} className="inline-block whitespace-nowrap animate-in fade-in zoom-in-95 duration-500 neon-rgb-text-mini text-xs">
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </nav>


              <div className="ml-auto hidden items-center gap-2 md:flex">
                <button
                  type="button"
                  onClick={() => navigate(rotatingCta.to)}
                  className="nav-theme-chip nav-theme-chip-active inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold"
                  data-testid="desktop-rotating-cta-button"
                >
                  <span key={`desktop-cta-${rotatingCta.to}-${menuRotationIndex}`} className="inline-flex items-center gap-2 animate-in fade-in zoom-in-95 duration-500 neon-rgb-text-mini text-xs">
                    {rotatingCta.label}
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </button>
              </div>

              <div className="nav-desktop-tools hidden md:flex gap-2 items-center">
                <UserProfileWidget />
                <ThemeSwitcher />
                <GoogleTranslate />
              </div>
              <button
                type="button"
                onClick={cycleNavPosition}
                className="nav-theme-chip nav-position-toggle inline-flex h-11 w-11 items-center justify-center rounded-full"
                aria-label={nextNavPositionLabel}
                title={nextNavPositionLabel}
                data-testid="nav-position-toggle"
              >
                <PositionIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="nav-theme-chip relative hidden h-11 w-11 items-center justify-center rounded-full lg:inline-flex"
                aria-label={`Ouvrir le panier (${count} article${count > 1 ? "s" : ""})`}
                data-testid="navbar-cart-button"
              >
                <ShoppingCart className="h-4 w-4" />
                {count > 0 && (
                  <span className="nav-theme-active-dot absolute -right-1 -top-1 grid h-[20px] min-w-[20px] place-items-center rounded-full px-1 text-[10px] font-bold text-white">
                    {count > 99 ? "99+" : count}
                  </span>
                )}
              </button>

              <motion.button
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9, rotate: -90 }}
                type="button"
                className="relative inline-flex h-12 w-12 items-center justify-center rounded-full lg:hidden overflow-hidden border-2"
                style={{
                  borderColor: "var(--nav-theme-accent)",
                  background: "linear-gradient(135deg, var(--nav-theme-accent), var(--nav-theme-accent-2))",
                  boxShadow: "0 0 20px var(--nav-theme-accent), inset 0 0 10px rgba(255,255,255,0.5)"
                }}
                onClick={() => setOpen(true)}
                aria-label="Ouvrir le menu mobile"
                aria-expanded={open}
                data-testid="mobile-nav-open-button"
              >
                <div className="absolute inset-0 bg-white/20 animate-pulse mix-blend-overlay"></div>
                <Menu className="h-6 w-6 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]" strokeWidth={2.5} />
              </motion.button>
            </div>

          </div>
        </div>
      </header>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="mobile-sheet-panel mnav-slim mnav-drawer w-[min(88vw,368px)] border-none bg-transparent p-1.5 shadow-none sm:p-2 overflow-hidden" data-testid="mobile-nav-sheet">
          <div className="mnav-backdrop absolute inset-0 -z-10" />
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation mobile ree3franc</SheetTitle>
            <SheetDescription>Navigation principale, accès rapides et liens utiles.</SheetDescription>
          </SheetHeader>
          <div className="mnav-shell mnav-glass-slim flex h-full flex-col overflow-hidden rounded-[1.5rem] relative z-10">
            <div className="mnav-section flex items-center justify-between gap-2 px-3 py-3">
              {renderLogo()}
              <div className="flex items-center gap-2">
                <Badge className="rounded-full border border-white/25 bg-white/10 px-2 py-0.5 text-[10px] font-black text-white">
                  {count}
                </Badge>
                <button
                  type="button"
                  onClick={() => setMobileLayout((v) => (v === "carousel" ? "list" : "carousel"))}
                  className="mnav-chip-slim inline-flex h-9 w-9 items-center justify-center rounded-full transition-all"
                  aria-label={mobileLayout === "carousel" ? "Affichage en liste" : "Affichage en carrousel"}
                  data-testid="mobile-nav-layout-toggle"
                >
                  {mobileLayout === "carousel" ? <Rows3 className="mnav-text h-4 w-4" /> : <GalleryHorizontal className="mnav-text h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={mobileMinimize}
                  className="mnav-chip-slim inline-flex h-9 w-9 items-center justify-center rounded-full transition-all"
                  aria-label="Réduire le menu en fenêtre flottante"
                  data-testid="mobile-nav-minimize-button"
                >
                  <Minimize2 className="mnav-text h-4 w-4" />
                </button>
                <SheetClose asChild>
                  <button
                    type="button"
                    className="mnav-chip-slim inline-flex h-9 w-9 items-center justify-center rounded-full transition-all hover:rotate-90"
                    aria-label="Fermer le menu mobile"
                    data-testid="mobile-nav-close-button"
                  >
                    <X className="h-4 w-4 text-white" />
                  </button>
                </SheetClose>
              </div>
            </div>

            <ScrollArea className="flex-1 px-2.5 py-3">
              <div className="space-y-6 pb-6">
                <div className="mnav-section flex items-center justify-between gap-3 p-3 rounded-2xl">
                  <div className="flex items-center gap-4 w-full justify-between">
                    <UserProfileWidget />
                    <div className="flex gap-2">
                      <ThemeSwitcher />
                      <GoogleTranslate />
                    </div>
                  </div>
                </div>

                {/* Priority Actions */}
                <div className="grid grid-cols-2 gap-3">
                  {quickActions.map((item, index) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={`mobile-quick-${item.to}`}
                        to={item.to}
                        onClick={() => setOpen(false)}
                        className="mnav-section mnav-tile-slim group relative flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 transition-all hover:scale-105 active:scale-95"
                        data-testid={`mobile-nav-quick-action-${index + 1}`}
                      >
                        <motion.div className="nav-emoji-3d" whileHover={{ rotate: 360, scale: 1.2 }} transition={{ duration: 0.5 }}>
                           <Icon className="mnav-text h-6 w-6 drop-shadow-[0_0_8px_rgba(0,0,0,0.45)]" />
                        </motion.div>
                        <span className="mnav-text text-[11px] font-black uppercase tracking-wider text-center line-clamp-1">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => {
                    setCartOpen(true);
                    setOpen(false);
                  }}
                  className="nav-theme-chip relative flex min-h-[52px] w-full items-center justify-between rounded-2xl px-4 py-3 text-left overflow-hidden border border-amber-500/30 bg-gradient-to-r from-amber-500/10 to-transparent"
                  data-testid="mobile-nav-quick-action-cart"
                >
                  <span className="inline-flex items-center gap-3 text-sm font-black text-amber-400 uppercase tracking-widest">
                    <ShoppingCart className="h-5 w-5" />
                    Ouvrir le panier
                  </span>
                  <span className="nav-theme-active-dot grid min-h-[28px] min-w-[28px] place-items-center rounded-full px-2 text-[12px] font-black text-white bg-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.6)]">
                    {count}
                  </span>
                </motion.button>

                <Separator className="bg-white/10" />

                {mobileGroups.map((group) => (
                  <div key={`drawer-${group.id}`} className="mnav-drawer-group rounded-[1.35rem] p-2.5">
                    <div className="mnav-text mb-2 flex items-center gap-2 px-1 text-[11px] font-black uppercase tracking-[0.18em]">
                      {group.id === "priority" && <Flame className="h-4 w-4 animate-pulse" />}
                      {group.id === "watch" && <Play className="h-4 w-4" />}
                      {group.id === "explore" && <Compass className="h-4 w-4" />}
                      {group.label}
                    </div>

                    {mobileLayout === "carousel" ? (
                      <DragScroller className="flex gap-2.5 pb-1" data-testid="mobile-nav-carousel">
                        {group.items.map((item) => {
                          const active = isActivePath(item.to);
                          return (
                            <Link
                              key={`drawer-card-${group.id}-${item.to}`}
                              to={item.to}
                              onClick={() => setOpen(false)}
                              aria-current={active ? "page" : undefined}
                              className={cn("mnav-drawer-card relative flex w-[132px] shrink-0 flex-col overflow-hidden rounded-2xl", active && "is-active")}
                              data-testid={`mobile-nav-card-${item.to.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "home"}`}
                            >
                              <span className="mnav-drawer-thumb block h-[74px] w-full overflow-hidden">
                                <img src={ROUTE_THUMBS[item.to] ?? ROUTE_THUMBS["/"]} alt="" loading="lazy" className="h-full w-full object-cover opacity-70" />
                              </span>
                              <span className="flex items-center gap-2 px-2.5 py-2">
                                <item.icon className="mnav-text h-4 w-4 shrink-0" />
                                <span className="mnav-text line-clamp-2 text-[11px] font-bold leading-tight">{item.label}</span>
                              </span>
                            </Link>
                          );
                        })}
                      </DragScroller>
                    ) : (
                      <div className="grid gap-2">
                        {group.items.map((item, idx) => {
                          const active = isActivePath(item.to);
                          return (
                            <motion.div key={`drawer-row-${group.id}-${item.to}`} initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.04 }}>
                              <Link
                                to={item.to}
                                onClick={() => setOpen(false)}
                                aria-current={active ? "page" : undefined}
                                className={cn("mnav-drawer-row group relative flex min-h-[58px] items-center gap-3 overflow-hidden rounded-2xl pr-3", active && "is-active")}
                                data-testid={`mobile-nav-link-${item.to.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "home"}`}
                              >
                                <span className="mnav-drawer-thumb block h-[58px] w-[76px] shrink-0 overflow-hidden">
                                  <img src={ROUTE_THUMBS[item.to] ?? ROUTE_THUMBS["/"]} alt="" loading="lazy" className="h-full w-full object-cover opacity-70" />
                                </span>
                                <span className="inline-flex min-w-0 flex-1 items-center gap-2.5">
                                  <item.icon className="mnav-text h-5 w-5 shrink-0" />
                                  <span className="mnav-text line-clamp-1 text-[12px] font-bold">{item.label}</span>
                                </span>
                                {active ? (
                                  <Zap className="mnav-text h-4 w-4 shrink-0 animate-pulse" />
                                ) : (
                                  <ChevronRight className="mnav-text h-4 w-4 shrink-0 opacity-60 transition-transform group-hover:translate-x-1" />
                                )}
                              </Link>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}


              </div>
            </ScrollArea>
          </div>
        </SheetContent>
      </Sheet>

      {/* Floating menu suggestions overlay */}
      <MobileNavFloater isOpen={floatingMenuOpen} onToggle={() => setFloatingMenuOpen(!floatingMenuOpen)} />

      {minimized && (
        <MobileMenuMiniWindow
          items={megaSections.map(({ to, label, icon }) => ({ to, label, icon }))}
          groups={mobileGroups.map((g) => ({
            id: g.id,
            label: g.label,
            items: g.items.map(({ to, label, icon }) => ({ to, label, icon })),
          }))}
          cartCount={count}
          onOpenCart={() => setCartOpen(true)}
          onExpand={mobileExpand}
          onClose={() => setMinimized(false)}
        />
      )}
    </>
  );
};
