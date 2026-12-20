import { useEffect, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { THEME_CATALOG } from "@/lib/legacyThemeCatalog";
import { applyLegacyAmbience, SITE_AMBIENCE_EVENT } from "@/lib/siteAmbiences";
import { AMBIENCE_ROTATION_EVENT, readAmbienceDuration, readAmbienceRotation, saveAmbienceDuration, saveAmbienceRotation } from "@/lib/ambienceRotation";
import { RotationDurationControl } from "./RotationDurationControl";
import "./SiteAmbiences.css";

export function LegacyAmbiencePalette() {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(() => localStorage.getItem("lovanet.theme"));
  const [rotation, setRotation] = useState(readAmbienceRotation);
  const [duration, setDuration] = useState(readAmbienceDuration);
  const [rotationError, setRotationError] = useState(false);
  useEffect(() => {
    const sync = () => setActive(localStorage.getItem("lovanet.theme"));
    const syncRotation = () => { setRotation(readAmbienceRotation()); setDuration(readAmbienceDuration()); };
    window.addEventListener(SITE_AMBIENCE_EVENT, sync);
    window.addEventListener(AMBIENCE_ROTATION_EVENT, syncRotation);
    window.addEventListener("storage", syncRotation);
    return () => {
      window.removeEventListener(SITE_AMBIENCE_EVENT, sync);
      window.removeEventListener(AMBIENCE_ROTATION_EVENT, syncRotation);
      window.removeEventListener("storage", syncRotation);
    };
  }, []);
  const normalized = query.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const choices = THEME_CATALOG.filter((theme) => [theme.label, theme.primaryHex, theme.accentHex, theme.tertiaryHex].join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalized));
  return <section className="mb-4 space-y-3" data-testid="legacy-ambience-palette">
    <h3 className="text-sm font-semibold">Dégradés de couleur · {THEME_CATALOG.length}</h3>
    <Button type="button" variant="outline" aria-pressed={rotation} onClick={() => setRotationError(!saveAmbienceRotation(!rotation))} data-testid="ambience-rotation-toggle">
      Rotation des couleurs : {rotation ? "activée" : "désactivée"}
    </Button>
    <RotationDurationControl label="Durée des couleurs" durationMs={duration} onSave={saveAmbienceDuration} />
    {rotationError && <p role="alert">Impossible d’enregistrer ce réglage sur cet appareil.</p>}
    <Input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Rechercher un dégradé" placeholder="Rechercher un dégradé" />
    <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto" role="group" aria-label="Dégradés du site">
      {choices.map((theme) => <Button key={theme.id} type="button" variant="ghost" className="ambience-choice h-auto min-h-14 justify-start whitespace-normal px-2 text-xs" onClick={() => applyLegacyAmbience(theme)} aria-pressed={active === theme.id} data-testid={`background-ambience-${theme.id}`}>
        <span className="ambience-swatch h-8 rounded border border-border" style={{ "--ambience-swatch": theme.swatch } as CSSProperties} aria-hidden="true" />
        <span className="ambience-label text-start">{theme.primaryHex.toUpperCase()}</span>
      </Button>)}
    </div>
  </section>;
}