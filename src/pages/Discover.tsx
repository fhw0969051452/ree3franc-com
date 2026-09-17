import { useEffect } from "react";
import { PageShell } from "@/components/PageShell";
import { getSiteOrigin } from "@/lib/siteOrigin";

/**
 * /monde — Page Monde.
 * Contenu retiré pour refonte ultérieure : seule la rubrique
 * (menu, navigation et titre) reste visible.
 */
const Discover = () => {
  useEffect(() => {
    document.body.setAttribute("data-hide-decors", "1");
    return () => {
      document.body.removeAttribute("data-hide-decors");
    };
  }, []);

  useEffect(() => {
    document.title = "Monde ree3franc";
    const PRIMARY_SITE = getSiteOrigin();
    const meta = (name: string, value: string, prop = false) => {
      const sel = prop ? `meta[property="${name}"]` : `meta[name="${name}"]`;
      let el = document.querySelector(sel) as HTMLMetaElement | null;
      if (!el) { el = document.createElement("meta"); prop ? el.setAttribute("property", name) : el.setAttribute("name", name); document.head.appendChild(el); }
      el.content = value;
    };
    meta("description", "Monde ree3franc : la porte d'entrée vers Moments Anime, Cinéma, la Sélection, les sorties Prochainement, les Actus et le Magasin collector.");
    meta("og:title", "Monde ree3franc", true);
    meta("og:description", "Monde ree3franc : Moments Anime, Cinéma, Sélection, Prochainement, Actus et Magasin collector.", true);
    meta("og:url", `${PRIMARY_SITE}/monde`, true);
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.appendChild(canonical); }
    canonical.href = `${PRIMARY_SITE}/monde`;
  }, []);

  return (
    <PageShell>
      <main className="min-h-[60vh]" data-testid="monde-page" />
    </PageShell>
  );
};

export default Discover;
