import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Clapperboard, Gamepad2, Library, Sparkles, Tv } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { useLocale } from "@/contexts/LocaleContext";
import { pageCopy } from "@/lib/pageCopy";

const links = ["/selection", "/moments", "/cinema", "/actus", "/magasin"];
const icons = [Tv, Library, Clapperboard, Gamepad2, Sparkles];

export default function IndustryTopics() {
  const { locale } = useLocale();
  const copy = pageCopy(locale);
  return (
    <PageShell>
      <Helmet>
        <title>{copy.industryTitle} | Central 20158</title>
        <meta name="description" content={copy.industryIntro} />
      </Helmet>
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6">
        <header className="mb-10 max-w-4xl">
          <h1 className="font-display text-4xl font-black sm:text-6xl">{copy.industryTitle}</h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-muted-foreground sm:text-lg">{copy.industryIntro}</p>
        </header>
        <div className="grid gap-4 md:grid-cols-2">
          {copy.topics.map(([title, description], index) => {
            const Icon = icons[index];
            return <Link key={title} to={links[index]} className="glass3d-panel flex min-h-36 items-start gap-4 rounded-lg border border-border p-5 transition-transform hover:-translate-y-1">
              <Icon className="mt-1 h-6 w-6 shrink-0 text-primary" />
              <span><strong className="block text-xl">{title}</strong><span className="mt-2 block leading-7 text-muted-foreground">{description}</span></span>
            </Link>;
          })}
        </div>
      </main>
    </PageShell>
  );
}