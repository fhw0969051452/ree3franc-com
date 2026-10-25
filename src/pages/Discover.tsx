import { useEffect } from "react";
import "./Discover.css";
import { PageShell } from "@/components/PageShell";
import { Carousel3DSection } from "@/components/Carousel3DSection";
import { getSiteOrigin } from "@/lib/siteOrigin";
import shopLeftVideo from "@/assets/shop-left-video.mp4.asset.json";
import shopCenterVideo from "@/assets/shop-center-video.mp4.asset.json";
import magasinBordDroitHaut from "@/assets/magasin-bord-droit-haut.mp4.asset.json";

const MONDE_VIDEOS = [
  { id: "monde-video-1", title: "Monde 01", video: shopLeftVideo.url },
  { id: "monde-video-2", title: "Monde 02", video: shopCenterVideo.url },
  { id: "monde-video-3", title: "Monde 03", video: magasinBordDroitHaut.url },
];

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
        <section className="relative mx-auto w-full max-w-[1600px] px-4 pt-8 lg:px-8" data-testid="monde-video-carousel">
          <Carousel3DSection
            items={MONDE_VIDEOS}
            className="h-[440px] sm:h-[560px]"
            hint="Faites glisser pour tourner"
            showLabels={false}
          />
        </section>
      </main>
    </PageShell>
  );
};

export default Discover;
