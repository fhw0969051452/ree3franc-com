import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  Cat,
  Check,
  Compass,
  Disc3,
  Film,
  Gamepad2,
  Mountain,
  Palette,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import "./SettingsPearlPanels.css";
import SiteModePreview from "@/components/SiteModePreview";
import { SiteModeAppInstall } from "@/components/SiteModeAppInstall";

const STORAGE_KEY = "lovanet:site-mode:v1";

type ModeCategory = {
  id: string;
  label: string;
  icon: LucideIcon;
  presets: number[];
  colors: [string, string][];
};

const categories: ModeCategory[] = [
  { id: "gaming", label: "Gaming", icon: Gamepad2, presets: [1, 2, 3, 4, 5], colors: [["#35f2c1", "#13a6f5"], ["#ffcb52", "#ff5c7a"], ["#a7ff4f", "#37d4b4"], ["#e6a4ff", "#7e83ff"], ["#ff6b42", "#e941a5"]] },
  { id: "cinema", label: "Cinéma", icon: Film, presets: [1, 2, 3, 4, 5], colors: [["#ffc66d", "#ff725e"], ["#d0d8e6", "#7182a0"], ["#efb85a", "#9b423c"], ["#64d8ff", "#4564df"], ["#ff4f6d", "#f4a848"]] },
  { id: "music", label: "Musique", icon: Disc3, presets: [1, 2, 3, 4, 5], colors: [["#4fffd2", "#ff54b8"], ["#ffbd65", "#d94a45"], ["#6ce8ff", "#7e83ff"], ["#dc78ff", "#4b7cff"], ["#ffe15c", "#ff754e"]] },
  { id: "sport", label: "Sport", icon: Trophy, presets: [1, 2, 3, 4, 5], colors: [["#bcff5a", "#24d98b"], ["#ffcf60", "#f06b43"], ["#62eaff", "#4386ec"], ["#ff708d", "#ffb858"], ["#c0a0ff", "#54c8f1"]] },
  { id: "pets", label: "Animalerie", icon: Cat, presets: [1, 2, 3, 4, 5], colors: [["#ffca88", "#f47b75"], ["#a8e978", "#4eaa74"], ["#f7a6c8", "#c979c7"], ["#60dded", "#4e91dc"], ["#ffe07a", "#83c886"]] },
  { id: "exploration", label: "Exploration", icon: Compass, presets: [1, 2, 3, 4, 5], colors: [["#83d8ff", "#8c83ff"], ["#c5f2ff", "#5da8d5"], ["#e3b874", "#b86b58"], ["#55dbcd", "#348fc0"], ["#a6ec8b", "#49a99c"]] },
  { id: "racing", label: "Course", icon: Activity, presets: [1, 2, 3, 4, 5], colors: [["#f9ed66", "#f25357"], ["#ff9a5b", "#db4f60"], ["#6fffd4", "#12a9c6"], ["#7bc7ff", "#a365ff"], ["#f6bd62", "#b75745"]] },
  { id: "anime", label: "Anime & manga", icon: Sparkles, presets: [1, 2, 3, 4, 5], colors: [["#ff7c77", "#ffc763"], ["#ff9ed7", "#91caff"], ["#d6d1c6", "#ef8c72"], ["#59e8ff", "#7d85ff"], ["#d6a1ff", "#ff8eae"]] },
  { id: "nature", label: "Nature", icon: Mountain, presets: [1, 2, 3, 4, 5], colors: [["#85db89", "#278e70"], ["#b3ed78", "#42b9a1"], ["#9bc9ff", "#7d8fe8"], ["#ffc878", "#ee875f"], ["#6ce5dc", "#917cff"]] },
  { id: "creation", label: "Création", icon: Palette, presets: [1, 2, 3, 4, 5], colors: [["#ff8d75", "#ffcf68"], ["#54dfcb", "#858cff"], ["#ffc1d8", "#d499ff"], ["#7cceff", "#58d6aa"], ["#f2e7d5", "#9ca9bd"]] },
];

const modeCopy: Record<string, { summaries: string[]; links: [{ label: string; to: string }, { label: string; to: string }] }> = {
  gaming: { summaries: ["Une arène lumineuse avec une énergie de tournoi.", "Une salle arcade aux couleurs pop et au rythme rapide.", "Une interface tactique, nette et concentrée.", "Un portail d’aventure aux reflets fantastiques.", "Un plateau de streaming vibrant et personnalisable."], links: [{ label: "Classements", to: "/podium" }, { label: "Explorer le hub", to: "/monde" }] },
  cinema: { summaries: ["Une entrée de première aux lumières chaudes.", "Un espace noir et blanc pour regarder sans distraction.", "Un hommage aux salles et affiches rétro.", "Une toile panoramique aux accents de grand spectacle.", "Un foyer de festival avec une lumière rouge profonde."], links: [{ label: "Voir les films", to: "/cinema" }, { label: "Bientôt -o- Nouveautés", to: "/prochainement" }] },
  music: { summaries: ["Un booth de DJ avec platine 3D et rythme lumineux.", "Un salon vinyle aux matières profondes et chaleureuses.", "Un espace de création live aux lumières de studio.", "Un club immersif aux accents électriques.", "Une scène ouverte avec une énergie de festival."], links: [{ label: "Ouvrir le studio", to: "/studio-ia" }, { label: "Voir les vidéos", to: "/moments" }] },
  sport: { summaries: ["Une ambiance de finale, portée par les couleurs du stade.", "Un terrain urbain direct et énergique.", "Un espace de performance précis et orienté progression.", "Un univers d’équipe chaleureux et rassembleur.", "Une arène nocturne aux lumières de combat."], links: [{ label: "Classement", to: "/podium" }, { label: "Découvrir", to: "/monde" }] },
  pets: { summaries: ["Un refuge accueillant pensé autour du bien-être animal.", "Une exploration de la faune et des grands espaces.", "Un jardin doux et curieux pour les amoureux des félins.", "Un monde aquatique aux teintes fraîches et fluides.", "Un espace complice pour les animaux du quotidien."], links: [{ label: "Boutique", to: "/magasin" }, { label: "Explorer", to: "/monde" }] },
  exploration: { summaries: ["Une carte céleste pour préparer la prochaine découverte.", "Une expédition claire dans les paysages polaires.", "Des ruines anciennes et une lumière d’aventure.", "Un grand large ouvert sur l’horizon.", "Un carnet de voyage pour les terres inconnues."], links: [{ label: "Ouvrir le monde", to: "/monde" }, { label: "Sélections", to: "/selection" }] },
  racing: { summaries: ["Un paddock de grand prix avec une allure de départ.", "Un rallye nocturne aux reflets de bitume.", "Un sprint urbain rapide et contrasté.", "Une piste futuriste aux lignes lumineuses.", "Un garage rétro inspiré des mécaniques classiques."], links: [{ label: "Classements", to: "/podium" }, { label: "Explorer", to: "/monde" }] },
  anime: { summaries: ["Une composition shonen énergique et héroïque.", "Un studio doux, pastel et expressif.", "Une galerie inspirée de l’encre et du papier.", "Un poste de pilotage mecha aux reflets techno.", "Un portail de fantasy aux couleurs illustrées."], links: [{ label: "^^=^^", to: "/moments" }, { label: "Catalogue", to: "/selection" }] },
  nature: { summaries: ["Une forêt profonde au calme enveloppant.", "Une serre lumineuse remplie de couleurs végétales.", "Un belvédère ouvert sur les reliefs de montagne.", "Un désert doré traversé de lumière.", "Une aurore boréale lente et changeante."], links: [{ label: "Explorer", to: "/monde" }, { label: "Actualités", to: "/actus" }] },
  creation: { summaries: ["Un atelier graphique ouvert à l’expérimentation.", "Un laboratoire créatif aux couleurs en mouvement.", "Une galerie éditoriale organisée comme une exposition.", "Un studio maker pour passer rapidement à l’action.", "Une toile minimaliste qui laisse respirer les contenus."], links: [{ label: "Studio IA", to: "/studio-ia" }, { label: "Objets & boutique", to: "/magasin" }] },
};

const findPreset = (id: string) => {
  for (const category of categories) {
    const index = category.presets.findIndex((_, presetIndex) => `${category.id}-${presetIndex + 1}` === id);
    if (index >= 0) return { category, index };
  }
  return null;
};

export const getSiteModeProfile = (id: string) => {
  const match = findPreset(id);
  if (!match) return null;
  const { category, index } = match;
  const copy = modeCopy[category.id];
  return {
    id,
    category,
    index,
    title: "Central 20158",
    version: index + 1,
    summary: copy.summaries[index],
    links: copy.links,
  };
};

const getStoredMode = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored && findPreset(stored) ? stored : "default";
  } catch {
    return "default";
  }
};

const applyMode = (id: string) => {
  const root = document.documentElement;
  const preset = findPreset(id);
  if (!preset) {
    root.removeAttribute("data-site-mode");
    root.style.removeProperty("--mode-accent");
    root.style.removeProperty("--mode-secondary");
    root.style.removeProperty("--mode-glow");
    root.style.removeProperty("--mode-variant");
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* storage may be unavailable */ }
    return;
  }

  const [accent, secondary] = preset.category.colors[preset.index];
  root.dataset.siteMode = id;
  root.style.setProperty("--mode-accent", accent);
  root.style.setProperty("--mode-secondary", secondary);
  root.style.setProperty("--mode-glow", `${accent}45`);
  root.style.setProperty("--mode-variant", String(preset.index + 1));
  try { localStorage.setItem(STORAGE_KEY, id); } catch { /* storage may be unavailable */ }
};

export const SiteModePicker = ({ hideTrigger = false, eventScope = "global" }: { hideTrigger?: boolean; eventScope?: string }) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [activeMode, setActiveMode] = useState(getStoredMode);
  const [draftMode, setDraftMode] = useState(activeMode);

  useEffect(() => {
    applyMode(activeMode);
  }, [activeMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const openPicker = () => {
    setDraftMode(activeMode);
    setOpen(true);
  };

  const confirmMode = () => {
    setActiveMode(draftMode);
    setOpen(false);
  };

  const openPreSite = (id: string) => {
    const target = modeCopy[findPreset(id)?.category.id ?? ""]?.links[0].to;
    setDraftMode(id);
    setActiveMode(id);
    setOpen(false);
    if (target && window.location.pathname !== target) {
      navigate(target);
      window.scrollTo({ top: 0 });
    }
  };

  const restoreDefault = () => {
    setActiveMode("default");
    setDraftMode("default");
    setOpen(false);
  };

  useEffect(() => {
    const showPicker = (event: Event) => {
      const requestedScope = (event as CustomEvent<{ scope?: string }>).detail?.scope ?? "global";
      if (requestedScope === eventScope) openPicker();
    };
    window.addEventListener("lovanet:site-mode-open", showPicker);
    return () => window.removeEventListener("lovanet:site-mode-open", showPicker);
  }, [activeMode, eventScope]);

  const activePreset = findPreset(activeMode);

  return (
    <>
      {!hideTrigger && (
        <button
          type="button"
          onClick={openPicker}
          className="site-mode-toggle inline-flex h-11 w-11 items-center justify-center rounded-full"
          aria-label="Choisir un mode de site"
          title={activePreset ? `Central 20158 · zone ${activePreset.category.label} · version ${activePreset.index + 1}` : "Choisir un mode de site"}
          data-testid="site-mode-toggle"
        >
          <Sparkles className="h-4 w-4" />
        </button>
      )}

      {open && createPortal(
        <div
          className="site-mode-overlay fixed inset-0 flex items-end justify-center p-2 sm:items-center sm:p-5"
          onClick={() => setOpen(false)}
          data-testid="site-mode-picker"
        >
          <section
            className="site-mode-panel site-mode-pearl-panel flex max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#101413] text-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
            aria-labelledby="site-mode-title"
            aria-modal="true"
            role="dialog"
          >
            <header className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-4 sm:px-6">
              <div>
                <p className="mb-1 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-200/75">
                  <Sparkles className="h-3.5 w-3.5" />                   10 zones à explorer · un seul monde
                </p>
                <h2 id="site-mode-title" className="text-lg font-semibold sm:text-xl">Central 20158</h2>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="site-mode-close-button inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full" aria-label="Fermer">
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="grid min-h-0 flex-1 md:grid-cols-[210px_minmax(0,1fr)]">
              <nav aria-label="Rubriques de modes" className="flex gap-2 overflow-x-auto border-b border-white/10 p-3 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r md:p-4">
                <button
                  type="button"
                  onClick={() => { if (!findPreset(draftMode)) setDraftMode("gaming-1"); }}
                  data-testid="site-mode-category-central"
                  className="flex shrink-0 items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-2.5 text-left text-sm text-white md:w-full"
                  aria-pressed="true"
                >
                  <Compass className="h-4 w-4" />
                  <span>Central 20158</span>
                  <span className="ml-auto hidden text-[10px] text-white/50 md:inline">10 zones</span>
                </button>
              </nav>

              <div className="min-h-0 overflow-y-auto p-4 sm:p-6">
                <div className="mb-5 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs text-white/45">Les anciens univers deviennent des quartiers</p>
                    <h3 className="mt-1 text-2xl font-semibold">Un seul monde, 50 expériences</h3>
                  </div>
                  <span className="text-xs text-white/45">{categories.reduce((total, item) => total + item.presets.length, 0)} modes</span>
                </div>
                {categories.map((zone) => {
                  const ZoneIcon = zone.icon;
                  return (
                    <section key={zone.id} className="mb-8" aria-labelledby={`site-mode-zone-${zone.id}`}>
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <h4 id={`site-mode-zone-${zone.id}`} className="flex items-center gap-2 text-sm font-semibold text-white/85">
                          <ZoneIcon className="h-4 w-4 text-emerald-200" /> Zone {zone.label}
                        </h4>
                        <span className="text-xs text-white/40">{zone.presets.length} expériences</span>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {zone.presets.map((version, index) => {
                          const id = `${zone.id}-${index + 1}`;
                          const [accent, secondary] = zone.colors[index];
                          const selected = draftMode === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => openPreSite(id)}
                              className={cn("site-mode-option-card group overflow-hidden rounded-xl border text-left transition duration-200 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white", selected ? "border-white/60 ring-1 ring-white/40" : "border-white/10 hover:border-white/30")}
                              aria-pressed={selected}
                              aria-label={`Central 20158, zone ${zone.label}, version ${version}`}
                              data-testid={`site-mode-option-${id}`}
                            >
                              <span className="site-mode-card-art">
                                <SiteModePreview categoryId={zone.id} index={index} accent={accent} secondary={secondary} />
                                <span className="relative flex items-center gap-2 text-xs font-medium text-white/85">
                                  <ZoneIcon className="h-4 w-4" />
                                  Central 20158 · zone {zone.label}
                                </span>
                                {selected && <span className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full border border-white/40 bg-black/30"><Check className="h-4 w-4" /></span>}
                              </span>
                              <span className="site-mode-option-copy block bg-[#171c1b] px-3 py-3">
                                <span className="block text-sm font-semibold">Zone {zone.label}</span>
                                <span className="mt-1 block text-xs font-medium text-white/65">Version {version}</span>
                                <span className="mt-1 block text-xs leading-relaxed text-white/50">{modeCopy[zone.id].summaries[index]}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>

            <SiteModeAppInstall />
            <footer className="flex flex-col-reverse gap-2 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <button type="button" onClick={restoreDefault} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 text-sm text-white/65 transition hover:bg-white/5 hover:text-white" data-testid="site-mode-reset">
                <RotateCcw className="h-4 w-4" /> Revenir au site par défaut
              </button>
              <button type="button" onClick={confirmMode} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-[#101413] transition hover:bg-emerald-100" data-testid="site-mode-apply">
                Appliquer ce mode <Check className="h-4 w-4" />
              </button>
            </footer>
          </section>
        </div>,
        document.body,
      )}
    </>
  );
};

export default SiteModePicker;