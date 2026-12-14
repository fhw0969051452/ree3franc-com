import { useState, useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Wand2, Check, Save, PanelsTopLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useLocale } from "@/contexts/LocaleContext";
import { menuText } from "@/lib/menuI18n";
import { Button } from "@/components/ui/button";
import { THEME_CATALOG } from "@/lib/legacyThemeCatalog";
import { SITE_AMBIENCES, SITE_AMBIENCE_EVENT, applyLegacyAmbience, clearAmbienceTokens } from "@/lib/siteAmbiences";
import { saveButtonAppearance } from "@/lib/buttonAppearance";
import { Switch } from "@/components/ui/switch";
import { GLASS_FINISH_EVENT, POLISHED_MENU_CODE, SILVER_MENU_CODE, SAVED_SITE_STYLE_CODE, captureSiteStyle, readSavedSiteStyle, restoreSiteStyle, saveCurrentSiteStyle, newestAppearanceFirst, readButtonGlass, readGlassFinish, readMenuPlate, saveButtonGlass, saveGlassFinish, savePolishedMenu, PRISM_SKIN_CODE, readPrismSkin, savePrismSkin } from "@/lib/glassFinish";
import { MENU_BAR_POSTERS_EVENT, readMenuBarPosters, saveMenuBarPosters } from "@/lib/menuBarPosters";
import { ImageThemePicker } from "./ImageThemePicker";
import { getMenuPopoverPosition } from "./menuPopoverPosition";
import "./SiteAmbiences.css";

type ThemeDef = {
  id: string;
  label: string;
  bg: string;
  preview: [string, string, string];
  auto?: boolean;
};

const THEMES: ThemeDef[] = [
  { id: "menthe-vibrant-cypher", label: "#F5D6A8", bg: "#F5D6A8", preview: ["#F5D6A8", "#22d3ee", "#10b981"] },
  { id: "default-blue", label: "#38BDF8", bg: "#020617", preview: ["#38bdf8", "#f472b6", "#8b5cf6"] },
  { id: "cyberpunk", label: "#22C55E", bg: "#09090b", preview: ["#22c55e", "#facc15", "#ef4444"] },
  { id: "kawaii", label: "#FF69B4", bg: "#fff0f5", preview: ["#ff69b4", "#ff1493", "#ba55d3"] },
  { id: "samurai", label: "#DC2626", bg: "#1a0f14", preview: ["#dc2626", "#b91c1c", "#eab308"] },
  { id: "aurora", label: "#2DD4BF", bg: "#071a1c", preview: ["#2dd4bf", "#22d3ee", "#818cf8"] },
  { id: "auto", label: "#0A1020", bg: "#0a1020", preview: ["#fcd34d", "#38bdf8", "#0f172a"], auto: true },
];

const PEARL_THEME: ThemeDef = { id: "pearl-rgb", label: "#F6F8FC", bg: "#f6f8fc", preview: ["#d9266e", "#1675ad", "#299345"] };
const AMBIENCE_THEMES: ThemeDef[] = SITE_AMBIENCES.map((theme) => ({ id: theme.id, label: theme.primaryHex.toUpperCase(), bg: theme.backgroundHex, preview: [theme.primaryHex, theme.accentHex, theme.tertiaryHex] }));
const ALL_THEMES = [...THEMES, PEARL_THEME, ...AMBIENCE_THEMES];
const ORDERED_THEMES = newestAppearanceFirst(ALL_THEMES);

const REAL_THEME_IDS = ["dark", "cyberpunk", "kawaii", "samurai", "aurora", "menthe-vibrant-cypher"];
const DEFAULT_THEME_ID = "default-blue";

function isDaytime(): boolean {
  const h = new Date().getHours();
  return h >= 7 && h < 19;
}

function resolveEffective(id: string): string {
  if (id === "auto") return isDaytime() ? "aurora" : DEFAULT_THEME_ID;
  return id;
}

let currentEffective = "dark";

function applyClasses(effectiveId: string) {
  const root = document.documentElement;
  [...REAL_THEME_IDS, DEFAULT_THEME_ID, "pearl-rgb"].forEach((id) => root.classList.remove(`theme-${id}`));
  clearAmbienceTokens();
  const recovered = THEME_CATALOG.find((item) => item.id === effectiveId);
  if (recovered) { applyLegacyAmbience(recovered); return; }
  const theme = ALL_THEMES.find((item) => item.id === effectiveId) ?? THEMES[0];
  if (!theme) return;
  const lightTheme = effectiveId === "kawaii" || effectiveId === "pearl-rgb" || effectiveId === "menthe-vibrant-cypher";
  root.classList.add(`theme-${effectiveId}`);
  root.dataset.menuTheme = effectiveId;
  root.style.setProperty("--menu-theme-background", theme.bg);
  root.style.setProperty("--menu-theme-accent", theme.preview[0]);
  root.style.setProperty("--menu-theme-accent-2", theme.preview[1]);
  root.style.setProperty("--menu-theme-accent-3", theme.preview[2]);
  root.style.setProperty("--menu-theme-ink", lightTheme ? "#382133" : "#f8fafc");
}

// Douce transition crossfade lors d'un changement de th\u00e8me (ou bascule jour/nuit).
function withThemeTransition(apply: () => void, fromBg: string) {
  if (typeof document === "undefined") {
    apply();
    return;
  }
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (reduce) {
    apply();
    return;
  }
  let veil = document.getElementById("fx-theme-veil") as HTMLDivElement | null;
  if (!veil) {
    veil = document.createElement("div");
    veil.id = "fx-theme-veil";
    veil.className = "fx-theme-veil";
    document.body.appendChild(veil);
  }
  veil.style.background = fromBg;
  veil.style.transition = "none";
  veil.style.opacity = "0.85";
  void veil.offsetWidth; // reflow
  apply();
  requestAnimationFrame(() => {
    if (!veil) return;
    veil.style.transition = "opacity 0.7s ease";
    veil.style.opacity = "0";
  });
}

function setEffective(effectiveId: string, animate: boolean) {
  if (effectiveId === currentEffective) return;
  const fromBg = THEMES.find((t) => t.id === currentEffective)?.bg || "#0a1020";
  const doApply = () => {
    applyClasses(effectiveId);
    currentEffective = effectiveId;
  };
  if (animate) withThemeTransition(doApply, fromBg);
  else doApply();
}

export function ThemeSwitcher({ className, compact = false, triggerLabel }: { className?: string; compact?: boolean; triggerLabel?: string }) {
  const panelId = compact ? "mobile-menu-skin-panel" : "site-ambience-options";
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [glassFinish, setGlassFinish] = useState(readGlassFinish);
  const [buttonGlass, setButtonGlass] = useState(readButtonGlass);
  const [menuPlate, setMenuPlate] = useState(readMenuPlate);
  const [prismSkin, setPrismSkin] = useState(readPrismSkin);
  const [menuBarPosters, setMenuBarPosters] = useState(readMenuBarPosters);
  const [savedStyle, setSavedStyle] = useState(() => readSavedSiteStyle() ?? captureSiteStyle());
  useEffect(() => {
    if (open && !readSavedSiteStyle()) setSavedStyle(saveCurrentSiteStyle());
  }, [open]);
  useEffect(() => {
    const sync = () => { setGlassFinish(readGlassFinish()); setButtonGlass(readButtonGlass()); setMenuPlate(readMenuPlate()); setMenuBarPosters(readMenuBarPosters()); };
    window.addEventListener(GLASS_FINISH_EVENT, sync);
    window.addEventListener(MENU_BAR_POSTERS_EVENT, sync);
    return () => { window.removeEventListener(GLASS_FINISH_EVENT, sync); window.removeEventListener(MENU_BAR_POSTERS_EVENT, sync); };
  }, []);
  const [activeTheme, setActiveTheme] = useState("aurora");
  const [hovered, setHovered] = useState<ThemeDef | null>(null);
  const [panelPosition, setPanelPosition] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const autoTimer = useRef<number | null>(null);

  const selectTheme = (id: string) => {
    localStorage.setItem("lovanet.theme", id);
    setActiveTheme(id);
    if (id === "pearl-rgb") saveButtonAppearance("pearl-rgb", "site", window.location.pathname);
    setEffective(resolveEffective(id), true);
  };

  useEffect(() => {
    // Défaut choisi par le propriétaire : teal-soft-holo #AFC3F4 ; respecte la préférence sauvegardée.
    const stored = localStorage.getItem("lovanet.theme");
    const saved = stored && (ALL_THEMES.some((theme) => theme.id === stored) || THEME_CATALOG.some((theme) => theme.id === stored)) ? stored : "teal-soft-holo";
    setActiveTheme(saved);
    currentEffective = "__init__"; // force premi\u00e8re application (sans animation)
    setEffective(resolveEffective(saved), false);
  }, []);

  useEffect(() => {
    const sync = () => { const id = localStorage.getItem("lovanet.theme"); if (id) { setActiveTheme(id); currentEffective = id; } };
    window.addEventListener(SITE_AMBIENCE_EVENT, sync);
    return () => window.removeEventListener(SITE_AMBIENCE_EVENT, sync);
  }, []);

  useEffect(() => {
    if (autoTimer.current) {
      window.clearInterval(autoTimer.current);
      autoTimer.current = null;
    }
    if (activeTheme === "auto") {
      autoTimer.current = window.setInterval(() => {
        setEffective(resolveEffective("auto"), true);
      }, 60 * 1000);
    }
    return () => {
      if (autoTimer.current) window.clearInterval(autoTimer.current);
    };
  }, [activeTheme]);

  useLayoutEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const trigger = triggerRef.current;
      const panel = panelRef.current;
      if (!trigger || !panel) return;
      setPanelPosition(getMenuPopoverPosition(trigger, panel, compact ? 320 : 224));
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, hovered, compact]);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
      setHovered(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", closeOnOutsidePointer);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("pointerdown", closeOnOutsidePointer);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <>
      <div className={cn("relative z-50", className)}>
        <Button
          ref={triggerRef}
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setOpen(!open)}
          className="ambience-trigger nav-theme-chip h-11 w-11"
          aria-label={triggerLabel ?? menuText(locale, "appearance")}
          aria-expanded={open}
          aria-controls={panelId}
          data-testid={compact ? "mobile-menu-skin-button" : "theme-switcher-button"}
        >
          <motion.div
            animate={{
              rotateZ: open ? 180 : 0,
              color: "var(--menu-theme-ink)",
              filter: "none"
            }}
            transition={{ duration: 0.4 }}
            className="relative z-10"
          >
            {compact ? <PanelsTopLeft className="h-5 w-5" /> : <Wand2 className="h-5 w-5" strokeWidth={2.5} />}
          </motion.div>


        </Button>
      </div>
      {open && typeof document !== "undefined" && createPortal(
        <div
          ref={panelRef}
          id={panelId}
          className={cn("site-ambience-menu glass3d-panel glass3d-surface pointer-events-auto fixed z-[10060] max-h-[75dvh] w-56 overflow-y-auto rounded-lg p-2 shadow-2xl", compact && "mobile-coded-palettes")}
          style={{
            top: panelPosition?.top ?? -1000,
            left: panelPosition?.left ?? -1000,
            width: panelPosition?.width,
            maxHeight: panelPosition?.maxHeight,
          }}
          onMouseLeave={() => setHovered(null)}
          data-testid={panelId}
        >
          <div className="flex items-center gap-1">
            <Button variant="ghost" type="button" data-testid="theme-option-saved-site-style" className="ambience-choice min-h-11 min-w-0 flex-1 justify-between rounded-lg px-3 py-2" aria-pressed={activeTheme === savedStyle.theme && glassFinish === savedStyle.finish && buttonGlass === savedStyle.glass && menuPlate === savedStyle.plate} onClick={() => { restoreSiteStyle(savedStyle); selectTheme(savedStyle.theme); setOpen(false); }}>
              <span className="flex items-center gap-2.5">
                <span className={cn("ambience-swatch h-6 w-10 shrink-0 rounded border border-border", savedStyle.plate === "silver" ? "silver-menu-swatch" : "polished-menu-swatch")} aria-hidden="true" />
                <span className="ambience-label">{SAVED_SITE_STYLE_CODE}</span>
              </span>
            </Button>
            <Button variant="ghost" size="icon" type="button" data-no-glass data-testid="save-current-site-style" title="Enregistrer le style actuel" aria-label="Enregistrer le style actuel" onClick={() => setSavedStyle(saveCurrentSiteStyle())}><Save className="h-4 w-4" /></Button>
          </div>
          <ImageThemePicker />
          <Button variant="ghost" type="button" data-testid="theme-option-prism-skin" className="ambience-choice w-full justify-between min-h-11 rounded-lg px-3 py-2" aria-pressed={prismSkin} onClick={() => { const next = !prismSkin; savePrismSkin(next); setPrismSkin(next); }}>
            <span className="flex items-center gap-2.5">
              <span className="ambience-swatch h-6 w-10 shrink-0 rounded border border-border" style={{ "--ambience-swatch": "linear-gradient(120deg,#ff4fa0,#ff9a3c,#16d6a0,#8b5cf6)" } as CSSProperties} aria-hidden="true" />
              <span className="ambience-label">{PRISM_SKIN_CODE}</span>
            </span>
          </Button>
          <Button
            variant="ghost"
            type="button"
            className="ambience-choice w-full justify-between min-h-11 rounded-lg px-3 py-2"
            aria-pressed={glassFinish === "glossy" && buttonGlass === "colored" && menuPlate === "silver"}
            data-testid="theme-option-silver-metal"
            onClick={() => { savePolishedMenu("silver"); setOpen(false); }}
          >
            <span className="flex items-center gap-2.5">
              <span className="ambience-swatch silver-menu-swatch h-6 w-10 shrink-0 rounded border border-border" aria-hidden="true" />
              <span className="ambience-label">{SILVER_MENU_CODE}</span>
            </span>
            {glassFinish === "glossy" && buttonGlass === "colored" && menuPlate === "silver" && <Check className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            type="button"
            className="ambience-choice w-full justify-between min-h-11 rounded-lg px-3 py-2"
            aria-pressed={glassFinish === "glossy" && buttonGlass === "colored" && menuPlate === "original"}
            data-testid="theme-option-polished-metal"
            onClick={() => { savePolishedMenu(); setOpen(false); }}
          >
            <span className="flex items-center gap-2.5">
              <span className="ambience-swatch polished-menu-swatch h-6 w-10 shrink-0 rounded border border-border" aria-hidden="true" />
              <span className="ambience-label">{POLISHED_MENU_CODE}</span>
            </span>
            {glassFinish === "glossy" && buttonGlass === "colored" && menuPlate === "original" && <Check className="h-4 w-4" />}
          </Button>
          <div className="flex items-center justify-between gap-3 px-3 pt-3">
            <label htmlFor="bulb-button-glass" className="text-sm font-semibold text-foreground">Boutons bulle de verre</label>
            <Switch id="bulb-button-glass" data-no-glass data-testid="bulb-button-glass" checked={buttonGlass === "bulb"} onCheckedChange={(checked) => saveButtonGlass(checked ? "bulb" : "colored")} />
          </div>
          <div className="mb-2 flex items-center justify-between gap-3 border-b border-border px-3 py-3">
            <label htmlFor="legacy-glass-finish" className="text-sm font-semibold text-foreground">Ancien aspect</label>
            <Switch id="legacy-glass-finish" data-no-glass data-testid="legacy-glass-finish" checked={glassFinish === "legacy"} onCheckedChange={(checked) => saveGlassFinish(checked ? "legacy" : "glossy")} />
          </div>
          <div className="mb-2 flex items-center justify-between gap-3 border-b border-border px-3 py-3">
            <label htmlFor="menu-bar-posters" className="text-sm font-semibold text-foreground">Boutons en affiches</label>
            <Switch id="menu-bar-posters" data-no-glass data-testid="menu-bar-posters" checked={menuBarPosters === "on"} onCheckedChange={(checked) => saveMenuBarPosters(checked ? "on" : "off")} />
          </div>
          <div className={compact ? "mobile-coded-palette-grid" : undefined}>
          {ORDERED_THEMES.map((t) => {
            const active = activeTheme === t.id;
            return (
              <Button
                variant="ghost"
                type="button"
                key={t.id}
                onMouseEnter={() => setHovered(t)}
                onFocus={() => setHovered(t)}
                onClick={() => {
                  selectTheme(t.id);
                  setOpen(false);
                }}
                className={cn("ambience-choice w-full justify-between h-auto min-h-11 whitespace-normal rounded-lg px-3 py-2", compact && "mobile-coded-palette-choice", active && "ring-1 ring-ring")}
                aria-pressed={active}
                data-testid={`theme-option-${t.id}`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className="ambience-swatch h-6 w-10 shrink-0 rounded border border-border"
                    style={{
                      "--ambience-swatch": `linear-gradient(135deg, ${t.preview[0]} 0%, ${t.preview[1]} 50%, ${t.preview[2]} 100%)`,
                    } as CSSProperties}
                    aria-hidden="true"
                  />
                  <span className="flex flex-col items-start leading-tight">
                    <span className="ambience-label text-start">{t.label}</span>
                  </span>
                </span>
                {active && <Check className="h-4 w-4" />}
              </Button>
            );
          })}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
