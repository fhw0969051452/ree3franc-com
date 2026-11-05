import { useEffect, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { THEME_CATALOG } from "@/lib/legacyThemeCatalog";
import { applyLegacyAmbience, SITE_AMBIENCE_EVENT } from "@/lib/siteAmbiences";
import "./SiteAmbiences.css";

export function LegacyAmbiencePalette() {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(() => localStorage.getItem("lovanet.theme"));
  useEffect(() => {
    const sync = () => setActive(localStorage.getItem("lovanet.theme"));
    window.addEventListener(SITE_AMBIENCE_EVENT, sync);
    return () => window.removeEventListener(SITE_AMBIENCE_EVENT, sync);
  }, []);
  const normalized = query.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const choices = THEME_CATALOG.filter((theme) => [theme.label, theme.primaryHex, theme.accentHex, theme.tertiaryHex].join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalized));
  return <section className="mb-4 space-y-3" data-testid="legacy-ambience-palette">
    <h3 className="text-sm font-semibold">Dégradés de couleur · {THEME_CATALOG.length}</h3>
    <Input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Rechercher un dégradé" placeholder="Rechercher un dégradé" />
    <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto" role="group" aria-label="Dégradés du site">
      {choices.map((theme) => <Button key={theme.id} type="button" variant="ghost" className="ambience-choice h-auto min-h-14 justify-start whitespace-normal px-2 text-xs" onClick={() => applyLegacyAmbience(theme)} aria-pressed={active === theme.id} data-testid={`background-ambience-${theme.id}`}>
        <span className="ambience-swatch h-8 rounded border border-border" style={{ "--ambience-swatch": theme.swatch } as CSSProperties} aria-hidden="true" />
        <span className="ambience-label text-start">{theme.primaryHex.toUpperCase()}</span>
      </Button>)}
    </div>
  </section>;
}