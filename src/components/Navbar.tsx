import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Compass,
  Film,
  Home,
  Mail,
  Play,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Trophy,
  Bot,
  PanelLeft,
  PanelRight,
  PanelTop,
  PanelBottom,
  Pin,
  PinOff,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { useCart } from "@/context/CartContext";
import { motion } from "framer-motion";

import GoogleTranslate from "@/components/GoogleTranslate";
import BackgroundVideoPicker from "@/components/BackgroundVideoPicker";
import SiteModePicker from "@/components/SiteModePicker";
import HelpBubble from "@/components/HelpBubble";
import { UserProfileWidget } from "@/components/UserProfileWidget";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { MobileNavFloater } from "@/components/MobileNavFloater";
import { NavSuggestionsBar } from "@/components/NavSuggestionsBar";
import siteLogoAsset from "@/assets/ree3franc-logo-anime.webp.asset.json";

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
const NAV_HOVER_COLLAPSE_MS = 2500;
const HOVER_MEDIA_QUERY = "(hover: hover) and (pointer: fine)";
const prefersHover = () =>
  typeof window !== "undefined" && window.matchMedia?.(HOVER_MEDIA_QUERY)?.matches === true;
const NAV_POSITION_KEY = "lovanet.nav.position";
const NAV_POSITION_DEFAULT_VERSION_KEY = "ree3franc.nav.position-default-version";
const NAV_POSITION_DEFAULT_VERSION = "bottom-v1";

type NavPosition = "top" | "bottom" | "left" | "right";
const NAV_PINNED_KEY = "ree3franc.nav.pinned";

const navPositions: NavPosition[] = ["top", "right", "bottom", "left"];

const getStoredNavPosition = (): NavPosition => {
  if (typeof window === "undefined") return "bottom";
  if (localStorage.getItem(NAV_POSITION_DEFAULT_VERSION_KEY) !== NAV_POSITION_DEFAULT_VERSION) {
    localStorage.setItem(NAV_POSITION_KEY, "bottom");
    localStorage.setItem(NAV_POSITION_DEFAULT_VERSION_KEY, NAV_POSITION_DEFAULT_VERSION);
    return "bottom";
  }
  const stored = localStorage.getItem(NAV_POSITION_KEY);
  return stored === "left" || stored === "right" || stored === "top" || stored === "bottom" ? stored : "bottom";
};

const getNextNavPosition = (position: NavPosition) => {
  const index = navPositions.indexOf(position);
  return navPositions[(index + 1) % navPositions.length];
};

const getRotatingDestination = (slotIndex: number, rotationIndex: number) =>
  rotatingDestinations[(slotIndex + rotationIndex) % rotatingDestinations.length];

export const Navbar = () => {
  const [menuRotationIndex, setMenuRotationIndex] = useState(0);
  const [floatingMenuOpen, setFloatingMenuOpen] = useState(false);
  const [navVisible, setNavVisible] = useState(true);
  const [navPosition, setNavPosition] = useState<NavPosition>(getStoredNavPosition);
  const [navPinned, setNavPinned] = useState<boolean>(() => typeof window !== "undefined" && localStorage.getItem(NAV_PINNED_KEY) === "1");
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
      navCollapseTimerRef.current = window.setTimeout(() => {
        if (!navPinnedRef.current) setNavVisible(false);
      }, delay);
    },
    [clearNavCollapseTimer],
  );

  const revealNav = useCallback(() => {
    setNavVisible(true);
    // Sur souris : repli rapide en chevron dès que la barre n'est plus survolée.
    // Sinon (tactile / clavier) : repli après le délai d'inactivité long.
    scheduleNavCollapse(navHoverRef.current || !prefersHover() ? NAV_IDLE_MS : NAV_HOVER_COLLAPSE_MS);
  }, [scheduleNavCollapse]);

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
  const navLinksRef = useRef<HTMLElement | null>(null);

  const selectNavPosition = useCallback(
    (position: NavPosition) => {
      setNavPosition(position);
      setPositionMenuOpen(false);
      revealNav();
    },
    [revealNav],
  );

  // Molette de souris : fait défiler les rubriques du menu (horizontal en haut, vertical en rail).
  useEffect(() => {
    const links = navLinksRef.current;
    const shell = navShellRef.current;
    if (!links || !shell) return;
    const onWheel = (event: WheelEvent) => {
      const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      if (!delta) return;
      if (navPosition === "top" || navPosition === "bottom") {
        if (links.scrollWidth <= links.clientWidth + 1) return;
        links.scrollLeft += delta;
      } else {
        if (shell.scrollHeight <= shell.clientHeight + 1) return;
        shell.scrollTop += delta;
      }
      event.preventDefault();
    };
    const target = navPosition === "top" || navPosition === "bottom" ? links : shell;
    target.addEventListener("wheel", onWheel, { passive: false });
    return () => target.removeEventListener("wheel", onWheel);
  }, [navPosition]);

  // Le conteneur garde un défilement horizontal hérité du mode haut :
  // en rail gauche/droite on le force à zéro et on l'annule en continu.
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
    const menuHeight = 176;
    if (navPosition === "top") {
      setPositionMenuStyle({
        top: Math.min(rect.bottom + 8, window.innerHeight - menuHeight - 8),
        left: Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)),
      });
    } else if (navPosition === "bottom") {
      setPositionMenuStyle({
        top: Math.max(8, rect.top - menuHeight - 8),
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
    // pointermove exclu : la barre ne doit pas clignoter à chaque déplacement
    // de souris hors de la barre ; le survol du chevron ou de la barre l'ouvre.
    const activityEvents: Array<keyof WindowEventMap> = ["pointerdown", "keydown", "scroll", "touchstart", "wheel"];
    activityEvents.forEach((eventName) => window.addEventListener(eventName, revealNav, { passive: true }));
    revealNav();
    return () => {
      activityEvents.forEach((eventName) => window.removeEventListener(eventName, revealNav));
      clearNavCollapseTimer();
    };
  }, [revealNav, clearNavCollapseTimer]);

  const { count, setOpen: setCartOpen } = useCart();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isActivePath = (to: string) => (to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`));
  const PositionIcon = navPosition === "top" ? PanelTop : navPosition === "bottom" ? PanelBottom : navPosition === "right" ? PanelRight : PanelLeft;
  // Chevron pointant vers le contenu : le repli s'ouvre vers la barre.
  const RevealIcon = navPosition === "top" ? ChevronDown : navPosition === "bottom" ? ChevronUp : navPosition === "right" ? ChevronLeft : ChevronRight;
  const nextNavPositionLabel = "Disposition du menu";

  const rotatingNavItems = Array.from({ length: desktopSlotCount }, (_, index) => getRotatingDestination(index, menuRotationIndex));
  const rotatingCta = getRotatingDestination(desktopSlotCount, menuRotationIndex);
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
    >
      <span className="nav-logo-pin relative inline-flex h-11 w-24 items-center justify-center overflow-hidden rounded-full p-[3px] sm:h-12 sm:w-28">
        <img
          src={siteLogoAsset.url}
          alt="Logo ree3franc"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = "/ree3franc-social-home.jpg";
          }}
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
        aria-label="Afficher la navigation"
        aria-hidden={navVisible}
        data-testid="nav-auto-reveal-trigger"
      >
        <RevealIcon className="h-5 w-5" />
      </button>

      <header data-nosnippet
        className={cn("site-navbar fixed z-50 px-2 pt-2 sm:px-3 lg:px-4", !navVisible && "site-navbar--idle-hidden")}
        data-nav-position={navPosition}
        data-nav-visible={navVisible ? "true" : "false"}
        data-testid="site-navbar"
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
            <div ref={navShellRef} className="nav-theme-shell nav-bar-shell flex min-h-[56px] items-center gap-2 rounded-[1.35rem] px-3 py-2 sm:min-h-[64px] sm:px-4 lg:px-5 xl:px-6">

              <span className="nav-cloud nav-cloud-1" aria-hidden="true" />
              <span className="nav-cloud nav-cloud-2" aria-hidden="true" />
              <span className="nav-cloud nav-cloud-3" aria-hidden="true" />
              <div className="flex items-center gap-2">
                {renderLogo()}
              </div>

              <div className="nav-top-only nav-suggestions-zone flex min-w-0 flex-1 items-center gap-2">
                <NavSuggestionsBar />
              </div>



              <nav ref={navLinksRef} className="nav-primary-links mx-auto hidden flex-1 items-center justify-center gap-1 md:flex">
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

              <HelpBubble label="Ton profil" hint="Connexion, favoris et infos de compte.">
                <UserProfileWidget />
              </HelpBubble>
              <div className="nav-desktop-tools hidden md:flex gap-2 items-center">
                <HelpBubble label="Ambiance du site" hint="Change les couleurs et le thème néon.">
                  <ThemeSwitcher />
                </HelpBubble>
                <HelpBubble label="Langue" hint="Traduit le site dans ta langue.">
                  <GoogleTranslate />
                </HelpBubble>
              </div>
              <HelpBubble
                label="Vidéo de fond"
                hint="Choisis la vidéo qui s'affiche derrière le site."
                autoShowKey="background-video"
                autoShowDelayMs={4200}
              >
                <BackgroundVideoPicker />
              </HelpBubble>
              <HelpBubble label="Mode du site" hint="Choisis un univers préconçu ou retrouve le site par défaut.">
                <SiteModePicker />
              </HelpBubble>
              <HelpBubble
                label="Disposition du menu"
                hint="Place la barre en haut, en bas, à gauche ou à droite."
                autoShowKey="nav-position"
                autoShowDelayMs={1800}
              >
                <button
                  type="button"
                  ref={positionToggleRef}
                  onClick={() => {
                    setPositionMenuOpen((open) => !open);
                    revealNav();
                  }}
                  className="nav-theme-chip nav-position-toggle inline-flex h-11 items-center justify-center gap-1 rounded-full px-2"
                  aria-label={nextNavPositionLabel}
                  aria-haspopup="menu"
                  aria-expanded={positionMenuOpen}
                  data-testid="nav-position-toggle"
                >
                  <PositionIcon className="h-4 w-4" />
                  <ChevronDown className={cn("h-3 w-3 transition-transform duration-200", positionMenuOpen && "rotate-180")} />
                </button>
              </HelpBubble>
              <HelpBubble label={navPinned ? "Barre fixée" : "Fixer la barre"} hint="Garde la barre toujours visible ou laisse-la se masquer.">
                <button
                  type="button"
                  onClick={() => setNavPinned((v) => !v)}
                  className="nav-theme-chip nav-pin-toggle inline-flex h-11 w-11 items-center justify-center rounded-full"
                  aria-pressed={navPinned}
                  aria-label={navPinned ? "Libérer la barre de menu" : "Fixer la barre de menu"}
                  data-testid="nav-pin-toggle"
                >
                  {navPinned ? <Pin className="h-4 w-4" /> : <PinOff className="h-4 w-4" />}
                </button>
              </HelpBubble>
              <HelpBubble label="Panier" hint="Retrouve les articles ajoutés depuis le Magasin.">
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
              </HelpBubble>

            </div>

          </div>
        </div>
      </header>

      {/* Floating menu suggestions overlay */}
      <MobileNavFloater isOpen={floatingMenuOpen} onToggle={() => setFloatingMenuOpen(!floatingMenuOpen)} />

      {/* Menu de placement de la barre : haut / gauche / droite */}
      {positionMenuOpen &&
        positionMenuStyle &&
        createPortal(
          <div
            ref={positionMenuRef}
            className="nav-position-menu"
            role="menu"
            aria-label="Position du menu"
            style={{ top: positionMenuStyle.top, left: positionMenuStyle.left }}
            data-testid="nav-position-menu"
          >
            {(["top", "bottom", "left", "right"] as NavPosition[]).map((position) => {
              const Icon = position === "top" ? PanelTop : position === "bottom" ? PanelBottom : position === "left" ? PanelLeft : PanelRight;
              const label =
                position === "top" ? "Menu en haut" : position === "bottom" ? "Menu en bas" : position === "left" ? "Menu à gauche" : "Menu à droite";
              const active = position === navPosition;
              return (
                <button
                  key={position}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => selectNavPosition(position)}
                  className={cn("nav-position-menu-item", active && "nav-position-menu-item-active")}
                  data-testid={`nav-position-option-${position}`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                  {active && <span className="nav-position-menu-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </>
  );
};
