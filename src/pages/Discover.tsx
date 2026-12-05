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
    document.title = "Monde Central 20158";
    const PRIMARY_SITE = getSiteOrigin();
    const meta = (name: string, value: string, prop = false) => {
      const sel = prop ? `meta[property="${name}"]` : `meta[name="${name}"]`;
      let el = document.querySelector(sel) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement("meta");
        if (prop) el.setAttribute("property", name);
        else el.setAttribute("name", name);
        document.head.appendChild(el);
      }
      el.content = value;
    };
    meta("description", "Monde Central 20158 : la porte d'entrée vers Moments Anime, Cinéma, la Sélection, les nouveautés, les Actus et le Magasin collector.");
    meta("og:title", "Monde Central 20158", true);
    meta("og:description", "Monde Central 20158 : Moments Anime, Cinéma, Sélection, Nouveautés, Actus et Magasin collector.", true);
    meta("og:url", `${PRIMARY_SITE}/monde`, true);
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.appendChild(canonical); }
    canonical.href = `${PRIMARY_SITE}/monde`;
  }, []);

  return (
    <PageShell>
      <main className="min-h-[60vh]" data-testid="monde-page">
      </main>
    </PageShell>
  );
};

export default Discover;
