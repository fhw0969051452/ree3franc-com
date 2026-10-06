import { Helmet } from "react-helmet-async";
import { PageShell } from "@/components/PageShell";
import { useLocale } from "@/contexts/LocaleContext";
import { pageCopy } from "@/lib/pageCopy";

const pageStructuredData = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "Central 20158 : anime, manga, cinéma et gaming",
  description: "Central 20158",
  url: "https://ree3franc.com/",
};

export default function RootLandingPage() {
  const { locale } = useLocale();
  const copy = pageCopy(locale);
  return (
    <PageShell>
      <Helmet>
        <title>{copy.homeTitle}</title>
        <meta name="description" content={copy.homeIntro} />
        <script type="application/ld+json">{JSON.stringify({ ...pageStructuredData, name: copy.homeTitle, description: copy.homeIntro, inLanguage: locale })}</script>
      </Helmet>
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6">
        <h1 className="max-w-5xl font-display text-4xl font-black sm:text-6xl">{copy.homeTitle}</h1>
        <p className="mt-5 max-w-3xl text-base leading-8 text-muted-foreground sm:text-lg">{copy.homeIntro}</p>
      </main>
    </PageShell>
  );
}
