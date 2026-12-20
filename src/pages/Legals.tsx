import { useEffect } from "react";
import { PageShell } from "@/components/PageShell";
import { getSiteOrigin } from "@/lib/siteOrigin";
import { cleanSearchMetadata, SITE_BRAND } from "@/lib/seoI18n";

const Legals = () => {
  useEffect(() => {
    document.title = cleanSearchMetadata(`Informations légales | ${SITE_BRAND}`);
    const desc = `Informations légales et politique de confidentialité du site ${SITE_BRAND}.`;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "description");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", desc);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", `${getSiteOrigin()}/legals`);
  }, []);

  return (
    <PageShell>
      <article className="container mx-auto px-4 lg:px-8 py-16 max-w-3xl">
        <header className="mb-10">
          <p className="text-xs uppercase tracking-[0.3em] text-primary mb-3">Informations</p>
          <h1 className="font-display text-4xl md:text-5xl font-extrabold tracking-tight">
            Mentions légales
          </h1>
        </header>

        <section className="space-y-10 text-sm md:text-base leading-relaxed text-foreground/90">
          <div>
            <h2 className="text-xl font-semibold mb-2 text-primary">Identification de l’éditeur</h2>
            <p>
              Le site utilise le nom public {SITE_BRAND} et le domaine gtgwhte.com. L’identité juridique et l’adresse
              du responsable de publication, ainsi que le nom de l’hébergeur, ne sont pas indiqués ici. Ces informations
              doivent être complétées par l’éditeur ; elles ne sont pas déduites du nom de marque.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-2 text-primary">Propriété intellectuelle</h2>
            <p>
              L’ensemble des éléments du site (textes, visuels, sons, logos, marques
              {` ${SITE_BRAND}`}) est protégé par le droit d’auteur. Toute
              reproduction, représentation ou diffusion sans autorisation écrite
              préalable est interdite. Les contenus tiers restent la propriété de
              leurs ayants droit respectifs.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-2 text-primary">Données personnelles &amp; cookies</h2>
            <p>
              Certaines fonctionnalités peuvent traiter des données de compte et des préférences enregistrées dans le
              navigateur. Les publicités et la mesure d’audience ne sont activées qu’avec votre accord ; vous pouvez
              modifier ce choix avec le bouton « Cookies ». Les pages ou services tiers ouverts depuis le site
              appliquent leurs propres politiques de confidentialité. Le formulaire de contact n’étant pas connecté,
              aucun message ne doit y être saisi.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-2 text-primary">Responsabilité</h2>
            <p>
              L’éditeur s’efforce d’assurer l’exactitude des informations publiées
              mais ne peut être tenu responsable des erreurs, omissions ou
              indisponibilités du service. Les liens vers des sites tiers ne
              sauraient engager la responsabilité de l’éditeur de GTGWHTE.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-2 text-primary">Contact</h2>
            <p>
              Aucun canal de contact vérifié n’est actuellement publié et le formulaire est désactivé. L’éditeur doit
              renseigner un moyen de contact fonctionnel pour les demandes relatives au site et aux données personnelles.
            </p>
          </div>
        </section>
      </article>
    </PageShell>
  );
};

export default Legals;