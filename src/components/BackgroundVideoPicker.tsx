import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { Images, X, Check, Play, Pause, Globe2, FileText, ImagePlus, Plus, Minus, Trash2, GripVertical, ArrowLeft, ArrowRight, ArrowDownToLine, Gem, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { LegacyAmbiencePalette } from "@/components/LegacyAmbiencePalette";
import { AnimatedBackgroundPalette } from "@/components/AnimatedBackgroundPalette";
import "./SettingsPearlPanels.css";
import BannerMediaManager from "@/components/BannerMediaManager";
import BackgroundSceneRemoval from "@/components/BackgroundSceneRemoval";
import BackgroundMediaPreview from "@/components/BackgroundMediaPreview";
import { BackgroundVideoSelectionPanel } from "@/components/BackgroundVideoSelectionPanel";
import { useAuth } from "@/contexts/AuthContext";
import { BACKGROUND_SLIDESHOW_EVENT, isBackgroundMediaDeleted, permanentlyDeleteBackgroundMedia } from "@/lib/backgroundSlideshowConfig";
import { saveBorderSettings } from "@/lib/borderBackgrounds";
import { BorderModeButtons } from "@/components/BorderBackground";
import { useLocale } from "@/contexts/LocaleContext";
import { menuText } from "@/lib/menuI18n";
import { getMenuPopoverPosition } from "@/components/menuPopoverPosition";
import { UI_LANGUAGES } from "@/lib/uiI18n";
import { SlideshowVisibilityToggles } from "@/components/SlideshowVisibilityToggles";
import { GTGWHTE_IMAGES, setGtgwhteImageSelection, setImageSlideshowPlaying, useGtgwhteSlideshow } from "@/lib/gtgwhteBackgrounds";
import {
  BUTTON_APPEARANCE_EVENT,
  getButtonStyle,
  loadButtonAppearance,
  normalizeButtonPage,
  saveButtonAppearance,
  type ButtonStyle,
  type ButtonStyleScope,
} from "@/lib/buttonAppearance";
import {
  BACKGROUND_VIDEOS,
  BACKGROUND_VIDEO_EVENT,
  DEFAULT_BACKGROUND_VIDEO_ID,
  getStoredBackgroundVideoId,
  setBackgroundVideoId,
  isBackgroundVideoPlaying,
  setBackgroundVideoPlaying,
  hasPageBackgroundVideo,
  clearPageBackgroundVideo,
  getAllBackgrounds,
  getSlideshowIds,
  setSlideshowIds,
  toggleSlideshowId,
  addCustomBackground,
  removeCustomBackground,
} from "@/lib/backgroundVideos";
import {
  FOOTER_BANNER_EVENT,
  getFooterBannerSize,
  isDragDismissEnabled,
  setDragDismissEnabled,
  setFooterBannerSize,
  type FooterBannerSize,
} from "@/lib/footerBannerPrefs";

/** Réduit l'image (max 1920 px, JPEG) pour qu'elle tienne dans le stockage du navigateur. */
const shrinkImage = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const src = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 1920 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(src);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = reject;
    img.src = src;
  });

export const BackgroundVideoPicker = ({ labeled = false }: { labeled?: boolean }) => {
  const { user } = useAuth();
  const canRemove = user?.role === "admin";
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [panelPosition, setPanelPosition] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const trigger = triggerRef.current;
      const panel = panelRef.current;
      if (!trigger || !panel) return;
      setPanelPosition(getMenuPopoverPosition(trigger, panel, 672));
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    window.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => window.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;
    const wheel = (event: WheelEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const vertical = target?.closest<HTMLElement>(".media-removal-list");
      if (vertical) {
        const delta = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
        const before = vertical.scrollTop;
        vertical.scrollTop += delta;
        if (vertical.scrollTop !== before) { event.preventDefault(); event.stopPropagation(); return; }
        panel.scrollTop += delta;
        event.preventDefault(); event.stopPropagation(); return;
      }
      let element = target?.parentElement ?? null;
      while (element && element !== panel) {
        if (getComputedStyle(element).overflowX === "auto" && element.scrollWidth > element.clientWidth + 1) {
          const delta = (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * (event.deltaMode === 1 ? 16 : 1);
          element.scrollLeft += delta;
          event.preventDefault(); event.stopPropagation(); return;
        }
        element = element.parentElement;
      }
      event.stopPropagation();
    };
    panel.addEventListener("wheel", wheel, { passive: false });
    return () => panel.removeEventListener("wheel", wheel);
  }, [open]);
  const { locale } = useLocale();
  const imageSlideshow = useGtgwhteSlideshow(locale);
  const languageLabel = UI_LANGUAGES.find((language) => language.code === locale)?.label ?? locale.toUpperCase();
  const location = useLocation();
  const pathname = location?.pathname;
  const [scope, setScope] = useState<"page" | "site">(() =>
    hasPageBackgroundVideo(pathname) ? "page" : "site",
  );
  const [current, setCurrent] = useState(() => getStoredBackgroundVideoId(pathname));
  const [playing, setPlaying] = useState(() => isBackgroundVideoPlaying(pathname));
  const [buttonStyle, setButtonStyle] = useState<ButtonStyle>(() =>
    getButtonStyle(loadButtonAppearance(), pathname ?? "/"),
  );
  const [buttonStyleScope, setButtonStyleScope] = useState<ButtonStyleScope>(() =>
    loadButtonAppearance().pages[normalizeButtonPage(pathname ?? "/")] ? "page" : "site",
  );
  const [buttonStyleNotice, setButtonStyleNotice] = useState("");
  const [allBackgrounds, setAllBackgrounds] = useState(() => getAllBackgrounds(locale));
  const [slideshow, setSlideshow] = useState(() => getSlideshowIds(locale));
  const [notice, setNotice] = useState("");
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const manageableBackgrounds = useMemo(() => {
    const images = allBackgrounds.filter((item) =>
      item.id.startsWith("gtgwhte-image-") || item.id.startsWith("custom-"),
    );
    const byId = new Map(images.map((item) => [item.id, item]));
    const active = slideshow.map((id) => byId.get(id)).filter((item): item is (typeof images)[number] => Boolean(item));
    const inactive = images.filter((item) => !slideshow.includes(item.id));
    return [...active, ...inactive];
  }, [allBackgrounds, slideshow]);

  useEffect(() => {
    const sync = () => {
      setCurrent(getStoredBackgroundVideoId(pathname));
      setPlaying(isBackgroundVideoPlaying(pathname));
      setAllBackgrounds(getAllBackgrounds(locale));
      setSlideshow(getSlideshowIds(locale));
    };
    sync();
    setScope(hasPageBackgroundVideo(pathname) ? "page" : "site");
    window.addEventListener(BACKGROUND_VIDEO_EVENT, sync as EventListener);
    window.addEventListener(BACKGROUND_SLIDESHOW_EVENT, sync);
    return () => { window.removeEventListener(BACKGROUND_VIDEO_EVENT, sync as EventListener); window.removeEventListener(BACKGROUND_SLIDESHOW_EVENT, sync); };
  }, [pathname, locale]);

  useEffect(() => {
    const syncButtonStyle = () => {
      const appearance = loadButtonAppearance();
      setButtonStyle(getButtonStyle(appearance, pathname ?? "/"));
      setButtonStyleScope(appearance.pages[normalizeButtonPage(pathname ?? "/")] ? "page" : "site");
    };
    syncButtonStyle();
    window.addEventListener(BUTTON_APPEARANCE_EVENT, syncButtonStyle);
    window.addEventListener("storage", syncButtonStyle);
    return () => {
      window.removeEventListener(BUTTON_APPEARANCE_EVENT, syncButtonStyle);
      window.removeEventListener("storage", syncButtonStyle);
    };
  }, [pathname]);

  const chooseButtonStyle = (style: ButtonStyle) => {
    try {
      saveButtonAppearance(style, buttonStyleScope, pathname ?? "/");
      setButtonStyle(style);
      setButtonStyleNotice("");
    } catch {
      setButtonStyleNotice(menuText(locale, "buttonAppearanceStorageError"));
    }
  };

  const syncImageSequence = (ids: string[]) => {
    setGtgwhteImageSelection(ids, locale);
    const recentImageIds = new Set(GTGWHTE_IMAGES.map((image) => image.id));
    const customIds = getSlideshowIds(locale).filter((id) => !recentImageIds.has(id));
    setSlideshowIds([...ids, ...customIds], locale);
  };

  const onUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    await importFiles(files);
  };

  const importFiles = async (files: File[]) => {
    let added = 0;
    for (const file of files.filter((item) => item.type.startsWith("image/"))) {
      try {
        const url = await shrinkImage(file);
        if (!addCustomBackground(url, file.name.replace(/\.[^.]+$/, ""), locale)) {
          setNotice("Stockage du navigateur plein : retirez une image avant d'en ajouter.");
          break;
        }
        added += 1;
      } catch {
        setNotice("Image illisible.");
      }
    }
    if (added) {
      setNotice(`${added} image(s) ajoutée(s) au défilement.`);
      setBackgroundVideoId(DEFAULT_BACKGROUND_VIDEO_ID, scope, pathname);
    }
  };

  const onDropFiles = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    void importFiles(Array.from(event.dataTransfer.files));
  };

  const moveSlide = (id: string, direction: -1 | 1) => {
    const currentIndex = slideshow.indexOf(id);
    const targetIndex = currentIndex + direction;
    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= slideshow.length) return;
    const next = [...slideshow];
    [next[currentIndex], next[targetIndex]] = [next[targetIndex], next[currentIndex]];
    setSlideshowIds(next, locale);
  };

  const dropSlideBefore = (targetId: string) => {
    if (!draggedId || draggedId === targetId || !slideshow.includes(draggedId) || !slideshow.includes(targetId)) return;
    const next = slideshow.filter((id) => id !== draggedId);
    next.splice(next.indexOf(targetId), 0, draggedId);
    setSlideshowIds(next, locale);
    setDraggedId(null);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const choose = (id: string) => {
    setBackgroundVideoId(id, scope, pathname);
    setCurrent(id);
  };

  const togglePlayback = () => {
    const next = !playing;
    if (next) setBackgroundVideoId(DEFAULT_BACKGROUND_VIDEO_ID, scope, pathname);
    setBackgroundVideoPlaying(next, pathname);
    saveBorderSettings(locale, { playing: next });
    setPlaying(next);
  };

  const applyScope = (next: "page" | "site") => {
    setScope(next);
    if (next === "site") clearPageBackgroundVideo(pathname);
    else setBackgroundVideoId(current, "page", pathname);
  };
  const removeMedia = async (url: string) => {
    if (!canRemove || !window.confirm("Retirer définitivement ce média du panneau et des fonds pour tous les visiteurs ?")) return;
    const error = await permanentlyDeleteBackgroundMedia(url);
    setNotice(error ?? "Média retiré définitivement des fonds.");
  };

  const [lightPanel, setLightPanel] = useState(() => {
    try {
      const savedMode = localStorage.getItem("bg-panel-mode");
      return savedMode ? savedMode === "light" : true;
    } catch {
      return true;
    }
  });
  const setPanelMode = (light: boolean) => { setLightPanel(light); try { localStorage.setItem("bg-panel-mode", light ? "light" : "dark"); } catch { /* optional */ } };

  const [bannerSize, setBannerSize] = useState<FooterBannerSize>(() => getFooterBannerSize());
  const [dragDismiss, setDragDismiss] = useState(() => isDragDismissEnabled());
  useEffect(() => {
    const sync = () => {
      setBannerSize(getFooterBannerSize());
      setDragDismiss(isDragDismissEnabled());
    };
    sync();
    window.addEventListener(FOOTER_BANNER_EVENT, sync as EventListener);
    return () => window.removeEventListener(FOOTER_BANNER_EVENT, sync as EventListener);
  }, []);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={cn("nav-theme-chip inline-flex h-11 items-center justify-center gap-2 rounded-full", labeled ? "px-4" : "w-11")}
        aria-label="Gérer les images de fond"
        title="Gérer les images de fond"
        data-testid="background-video-toggle"
      >
        <Images className="h-4 w-4" />
        {labeled && <span className="text-xs">Choisir les médias</span>}
      </button>

      {open &&
        createPortal(
          <div
            className="pointer-events-none fixed inset-0 z-[10040]"
            data-testid="background-video-carousel"
          >
            <div
              ref={panelRef}
              className="background-picker-panel glass-clear-panel pointer-events-auto fixed overflow-y-auto rounded-3xl p-4"
              style={{
                top: panelPosition?.top ?? -1000,
                left: panelPosition?.left ?? 12,
                width: panelPosition?.width,
                maxHeight: panelPosition?.maxHeight,
              }}
              data-panel-mode={lightPanel ? "light" : "dark"}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="background-picker-heading text-base font-bold tracking-wide">Décors et scènes</h2>
                  <p className="mt-1 text-xs opacity-75">Choisissez les images et vidéos qui accompagnent votre navigation.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="nav-theme-chip inline-flex h-9 w-9 items-center justify-center rounded-full"
                  aria-label="Fermer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mb-4 rounded-2xl border border-white/15 p-3" data-testid="gtgwhte-image-slideshow">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs uppercase tracking-[0.16em]">Images GTGWHTE · 1 min 20 s</p>
                  <button type="button" className="nav-theme-chip rounded-full px-4 py-2 text-xs" aria-pressed={imageSlideshow.playing}
                    onClick={() => { try { const next = !imageSlideshow.playing; setImageSlideshowPlaying(next); if (next) { choose(DEFAULT_BACKGROUND_VIDEO_ID); setBackgroundVideoPlaying(false, pathname); } setNotice(""); } catch { setNotice("Impossible d'enregistrer ce réglage sur cet appareil."); } }}>
                    {imageSlideshow.playing ? "Mettre les images en pause" : "Lire les images"}
                  </button>
                  <button type="button" onClick={togglePlayback} className="nav-theme-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs"
                    data-testid="background-video-playback" aria-pressed={playing}
                    aria-label={playing ? "Mettre le diaporama vidéo en pause" : "Lire le diaporama vidéo"}>
                    {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {playing ? "Pause vidéo" : "Lire les vidéos"}
                  </button>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {GTGWHTE_IMAGES.filter(image => !isBackgroundMediaDeleted(image.url)).map(image => {
                    const selected = imageSlideshow.images.some(item => item.id === image.id);
                    const selectedIds = imageSlideshow.images.map(item => item.id);
                    return <div key={image.id} className="nav-theme-chip w-32 shrink-0 overflow-hidden rounded-xl p-1 text-xs">
                      <img src={image.url} alt="" loading="lazy" className="aspect-video w-full rounded-lg object-cover" />
                      <button type="button" className="w-full py-1" aria-pressed={selected} onClick={() => { try { syncImageSequence(selected ? selectedIds.filter((id) => id !== image.id) : [...selectedIds, image.id]); choose(DEFAULT_BACKGROUND_VIDEO_ID); setBackgroundVideoPlaying(false, pathname); setNotice(""); } catch { setNotice("Impossible d'enregistrer ce réglage sur cet appareil."); } }}>
                        {image.label} · {selected ? "Activée" : "Désactivée"}
                      </button>
                      <button type="button" className="w-full py-1 underline" aria-label={`Afficher ${image.label} seule`} onClick={() => { try { syncImageSequence([image.id]); choose(DEFAULT_BACKGROUND_VIDEO_ID); setBackgroundVideoPlaying(false, pathname); setNotice(""); } catch { setNotice("Impossible d'enregistrer ce réglage sur cet appareil."); } }}>Afficher seule</button>
                    </div>;
                  })}
                </div>
                {notice && <p role="status" className="mt-2 text-xs text-foreground">{notice}</p>}
              </div>

              <BackgroundVideoSelectionPanel locale={locale} onPlay={() => { choose(DEFAULT_BACKGROUND_VIDEO_ID); setBackgroundVideoPlaying(true, pathname); }} />

              <BackgroundSceneRemoval backgrounds={[...allBackgrounds, ...GTGWHTE_IMAGES.filter(image => !isBackgroundMediaDeleted(image.url))]} />

              <Button variant="ghost" className="mb-3 w-full" aria-expanded={settingsOpen} onClick={() => setSettingsOpen(value => !value)}>Autres réglages et aperçus</Button>
              {settingsOpen && <>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => applyScope("page")}
                  className={cn(
                    "nav-theme-chip inline-flex items-center gap-2 rounded-full px-4 py-2 font-orbitron text-[0.65rem] uppercase tracking-[0.14em]",
                    scope === "page" && "ring-1 ring-emerald-400",
                  )}
                  data-testid="background-video-scope-page"
                  aria-pressed={scope === "page"}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Cette page
                </button>

                <button
                  type="button"
                  onClick={() => applyScope("site")}
                  className={cn(
                    "nav-theme-chip inline-flex items-center gap-2 rounded-full px-4 py-2 font-orbitron text-[0.65rem] uppercase tracking-[0.14em]",
                    scope === "site" && "ring-1 ring-emerald-400",
                  )}
                  data-testid="background-video-scope-site"
                  aria-pressed={scope === "site"}
                >
                  <Globe2 className="h-3.5 w-3.5" />
                  Tout le site
                </button>
              </div>

              <section className="mb-4 rounded-2xl border border-white/15 p-3" data-testid="button-appearance-settings">
                <p className="mb-2 text-xs uppercase tracking-[0.16em]">{menuText(locale, "buttonAppearance")}</p>
                <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label={menuText(locale, "applyStyleTo")}>
                  <span className="mr-auto text-xs opacity-75">{menuText(locale, "applyStyleTo")}</span>
                  <button
                    type="button"
                    onClick={() => setButtonStyleScope("page")}
                    className={cn("nav-theme-chip rounded-full px-4 py-2 text-xs", buttonStyleScope === "page" && (buttonStyle === "white" ? "ring-1 ring-black" : "ring-1 ring-white"))}
                    aria-pressed={buttonStyleScope === "page"}
                    data-testid="button-style-scope-page"
                  >
                    {menuText(locale, "thisPage")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setButtonStyleScope("site")}
                    className={cn("nav-theme-chip rounded-full px-4 py-2 text-xs", buttonStyleScope === "site" && (buttonStyle === "white" ? "ring-1 ring-black" : "ring-1 ring-white"))}
                    aria-pressed={buttonStyleScope === "site"}
                    data-testid="button-style-scope-site"
                  >
                    {menuText(locale, "entireSite")}
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label={menuText(locale, "buttonAppearance")}>
                  <Button type="button" variant="ghost" onClick={() => chooseButtonStyle("pearl-rgb")} className="nav-theme-chip h-auto whitespace-normal px-4 py-2 text-xs" aria-pressed={buttonStyle === "pearl-rgb"} data-testid="button-style-pearl-rgb">
                    <Gem className="h-3.5 w-3.5" /><span>Blanc nacré · RGB</span>
                  </Button>
                  <button
                    type="button"
                    onClick={() => chooseButtonStyle("pearl")}
                    className={cn("nav-theme-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs", buttonStyle === "pearl" && "ring-1 ring-white")}
                    aria-pressed={buttonStyle === "pearl"}
                    data-testid="button-style-pearl"
                  >
                    <Gem className="h-3.5 w-3.5" />
                    {menuText(locale, "pearl")}
                  </button>
                  <button
                    type="button"
                    onClick={() => chooseButtonStyle("white")}
                    className={cn("nav-theme-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs", buttonStyle === "white" && "ring-1 ring-black")}
                    aria-pressed={buttonStyle === "white"}
                    data-testid="button-style-white-black"
                  >
                    {menuText(locale, "whiteButtonsBlackText")}
                  </button>
                  <button
                    type="button"
                    onClick={() => chooseButtonStyle("multicolor")}
                    className={cn("nav-theme-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs", buttonStyle === "multicolor" && "ring-1 ring-white")}
                    aria-pressed={buttonStyle === "multicolor"}
                    data-testid="button-style-multicolor"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {menuText(locale, "multicolorButtons")}
                  </button>
                </div>
                {buttonStyleNotice && <p className="mt-2 text-xs text-rose-700" role="status">{buttonStyleNotice}</p>}
              </section>

              <LegacyAmbiencePalette />
              <AnimatedBackgroundPalette />
              <SlideshowVisibilityToggles />

              <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 p-3" data-testid="background-border-section">
                <p className="mr-auto text-xs uppercase tracking-[0.16em]">Affichage du fond</p>
                <BorderModeButtons />
              </div>

              <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 p-3" data-testid="background-panel-mode">
                <p className="mr-auto text-xs uppercase tracking-[0.16em]">Mode du panneau</p>
                <button type="button" onClick={() => setPanelMode(false)} aria-pressed={!lightPanel} className={cn("nav-theme-chip rounded-full px-4 py-2 text-[0.65rem] uppercase tracking-[0.14em]", !lightPanel && "ring-1 ring-emerald-400")}>Sombre</button>
                <button type="button" onClick={() => setPanelMode(true)} aria-pressed={lightPanel} className={cn("nav-theme-chip rounded-full px-4 py-2 text-[0.65rem] uppercase tracking-[0.14em]", lightPanel && "ring-1 ring-white")} data-testid="background-panel-mode-light">Blanc translucide</button>
              </div>

              <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 p-3" data-testid="footer-banner-options">
                <p className="mr-auto text-xs uppercase tracking-[0.16em]">Bannière flottante</p>
                <button type="button" onClick={() => setFooterBannerSize("compact")} aria-pressed={bannerSize === "compact"} className={cn("nav-theme-chip rounded-full px-4 py-2 text-[0.65rem] uppercase tracking-[0.14em]", bannerSize === "compact" && "ring-1 ring-emerald-400")} data-testid="footer-banner-size-compact">Réduite</button>
                <button type="button" onClick={() => setFooterBannerSize("normal")} aria-pressed={bannerSize === "normal"} className={cn("nav-theme-chip rounded-full px-4 py-2 text-[0.65rem] uppercase tracking-[0.14em]", bannerSize === "normal" && "ring-1 ring-emerald-400")} data-testid="footer-banner-size-normal">Grande</button>
                <button type="button" onClick={() => setDragDismissEnabled(!dragDismiss)} aria-pressed={dragDismiss} className={cn("nav-theme-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-[0.65rem] uppercase tracking-[0.14em]", dragDismiss && "ring-1 ring-emerald-400")} data-testid="footer-banner-drag-dismiss">
                  <ArrowDownToLine className="h-3.5 w-3.5" />
                  Retirer en tirant
                </button>
              </div>

              <BannerMediaManager />

              <div className="mb-4 rounded-2xl border border-white/15 p-3" data-testid="background-slideshow-manager">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="shop-rgb-text text-xs uppercase tracking-[0.16em]">
                     Images qui défilent — {languageLabel} ({slideshow.length})
                  </p>
                  <label
                    className="nav-theme-chip inline-flex min-h-20 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-300/40 px-6 py-3 text-center text-[0.65rem] uppercase tracking-[0.14em]"
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={onDropFiles}
                    data-testid="background-upload-zone"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span className="shop-rgb-text">Importer mes images</span>
                    <span className="text-[0.6rem] normal-case text-foreground/70">Cliquez ou déposez-les ici</span>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={onUpload} data-testid="background-slideshow-upload" />
                  </label>
                </div>
                {notice && <p className="mb-2 text-xs text-foreground">{notice}</p>}
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {manageableBackgrounds.map((item, index) => {
                    const inShow = slideshow.includes(item.id);
                    const slideIndex = slideshow.indexOf(item.id);
                    return (
                      <div
                        key={item.id}
                        className={cn("background-picker-image-card relative w-36 shrink-0 overflow-hidden rounded-xl border border-white/15", draggedId === item.id && "opacity-50")}
                        draggable={inShow && !item.id.startsWith("gtgwhte-image-")}
                        onDragStart={() => setDraggedId(item.id)}
                        onDragEnd={() => setDraggedId(null)}
                        onDragOver={(event) => inShow && event.preventDefault()}
                        onDrop={() => dropSlideBefore(item.id)}
                        data-testid={`slideshow-card-${item.id}`}
                      >
                        <div className="relative">
                          <img src={item.url} alt={`Image ${String(index + 1).padStart(2, "0")}`} className={cn("aspect-video w-full object-cover", !inShow && "opacity-40")} />
                          <span className="absolute left-1.5 top-1.5 rounded-md border border-white/20 bg-black/75 px-2 py-1 text-xs font-bold text-white">
                            {inShow ? String(slideIndex + 1).padStart(2, "0") : "—"}
                          </span>
                          {inShow && <GripVertical className="absolute right-1.5 top-1.5 h-5 w-5 text-white drop-shadow" aria-hidden="true" />}
                        </div>
                        <p className="truncate px-2 pt-1 text-[0.65rem] text-foreground" title={item.label}>{item.label}</p>
                        <div className="flex items-center justify-between gap-1 p-1">
                          {canRemove && <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Retirer définitivement cette image" title="Retirer définitivement" onClick={() => void removeMedia(item.url)}><Trash2 className="h-3 w-3" /></Button>}
                          <button
                            type="button"
                             onClick={() => {
                               if (item.id.startsWith("gtgwhte-image-")) {
                                 const next = imageSlideshow.images.map((image) => image.id);
                                 syncImageSequence(inShow ? next.filter((id) => id !== item.id) : [...next, item.id]);
                                 return;
                               }
                               toggleSlideshowId(item.id, locale);
                             }}
                            className="nav-theme-chip inline-flex items-center gap-1 rounded-full px-2 py-1 text-[0.6rem] text-foreground"
                            aria-pressed={inShow}
                            title={inShow ? "Retirer du défilement" : "Ajouter au défilement"}
                          >
                            {inShow ? <Minus className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                            {inShow ? "Retirer" : "Ajouter"}
                          </button>
                          {item.id.startsWith("custom-") && (
                            <button
                              type="button"
                               onClick={() => removeCustomBackground(item.id, locale)}
                              className="nav-theme-chip inline-flex h-6 w-6 items-center justify-center rounded-full text-foreground"
                              aria-label="Supprimer l'image"
                              title="Supprimer l'image"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                        {inShow && (
                          <div className="flex items-center justify-center gap-1 border-t border-white/10 p-1">
                            <button type="button" onClick={() => moveSlide(item.id, -1)} disabled={slideIndex === 0} className="nav-theme-chip inline-flex h-7 w-7 items-center justify-center rounded-full disabled:opacity-30" aria-label="Déplacer vers la gauche" title="Déplacer vers la gauche">
                              <ArrowLeft className="h-3.5 w-3.5" />
                            </button>
                            <span className="text-[0.55rem] uppercase text-foreground/65">Glisser</span>
                            <button type="button" onClick={() => moveSlide(item.id, 1)} disabled={slideIndex === slideshow.length - 1} className="nav-theme-chip inline-flex h-7 w-7 items-center justify-center rounded-full disabled:opacity-30" aria-label="Déplacer vers la droite" title="Déplacer vers la droite">
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => { choose(DEFAULT_BACKGROUND_VIDEO_ID); setBackgroundVideoPlaying(true, pathname); setPlaying(true); }}
                  className="nav-theme-chip mt-2 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[0.65rem] uppercase tracking-[0.14em] text-foreground"
                >
                  <Play className="h-3.5 w-3.5" /> Restaurer le fond par défaut
                </button>
              </div>

              <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
                {allBackgrounds.filter(video => !video.id.startsWith("custom-")).map((video) => {
                  const active = video.id === current;
                  return (
                    <div
                      key={video.id}
                      className={cn(
                        "background-picker-video-card group relative w-56 shrink-0 snap-start overflow-hidden rounded-2xl border transition",
                        active
                          ? "border-emerald-400 shadow-[0_0_25px_rgba(0,255,157,0.35)]"
                          : "border-white/15 hover:border-emerald-300/60",
                      )}
                      data-testid={`background-video-option-${video.id}`}
                      data-active={active}
                    >
                      <BackgroundMediaPreview url={video.url} image={video.mediaType === "image"} />
                      <Button variant="ghost" onClick={() => choose(video.id)} aria-pressed={active} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs">
                        {video.label}
                        {active && <Check className="h-3.5 w-3.5 text-emerald-300" />}
                      </Button>
                      {canRemove && <Button variant="ghost" size="icon" className="absolute left-1 top-1 h-7 w-7" aria-label="Retirer définitivement ce fond" title="Retirer définitivement" onClick={() => void removeMedia(video.url)}><Trash2 className="h-3 w-3" /></Button>}
                    </div>
                  );
                })}
              </div>
              </>}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};

export default BackgroundVideoPicker;
