import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Clapperboard, Gamepad2, Library, Sparkles, Tv } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { useLocale } from "@/contexts/LocaleContext";
import { pageCopy } from "@/lib/pageCopy";
import { cleanRubricSeo, cleanSearchMetadata, metaFor, type RouteKey } from "@/lib/seoI18n";

const links = ["/selection", "/moments", "/cinema", "/actus", "/magasin"];
const icons = [Tv, Library, Clapperboard, Gamepad2, Sparkles];

export default function IndustryTopics() {
  const { locale } = useLocale();
  const copy = pageCopy(locale);
  const metadata = metaFor(locale, "/thematiques");
  const serviceRoutes: RouteKey[] = ["/magasin", "/selection", "/cinema", "/prochainement", "/actus", "/moments", "/partenaires", "/connexion", "/nous-ecrire"];
  return (
    <PageShell>
      <Helmet>
        <title>{cleanSearchMetadata(metadata.title)}</title>
        <meta name="description" content={cleanSearchMetadata(metadata.description)} />
      </Helmet>
      <main className="industry-topics-page mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6">
        <header className="mb-10 max-w-4xl">
          <h1 className="neon-rgb-text-mini font-display text-4xl font-black sm:text-6xl">{cleanRubricSeo(copy.industryTitle)}</h1>
          <p className="neon-rgb-text-mini mt-5 max-w-3xl text-base leading-8 sm:text-lg">{cleanRubricSeo(copy.industryIntro)}</p>
        </header>
        <div className="grid gap-4 md:grid-cols-2">
          {copy.topics.map(([title, description], index) => {
            const Icon = icons[index];
            return <Link key={title} to={links[index]} className="glass3d-panel flex min-h-36 items-start gap-4 rounded-lg border border-border p-5 transition-transform hover:-translate-y-1">
              <Icon className="industry-topic-icon mt-1 h-6 w-6 shrink-0" />
              <span><strong className="neon-rgb-text-mini block text-xl">{cleanRubricSeo(title)}</strong><span className="neon-rgb-text-mini mt-2 block leading-7">{cleanRubricSeo(description)}</span></span>
            </Link>;
          })}
        </div>
        <nav aria-label={locale === "fr" ? "Rubriques du site" : "Site navigation"} className="mt-10 grid gap-4 md:grid-cols-2">
          {serviceRoutes.map((route) => {
            const service = metaFor(locale, route);
            return <Link key={route} to={route} className="glass3d-panel rounded-lg border border-border p-5">
              <h2 className="font-display text-xl font-bold">{service.title.split(" | ")[0]}</h2>
              <p className="mt-3 leading-7">{service.description}</p>
            </Link>;
          })}
        </nav>
      </main>
    </PageShell>
  );
}