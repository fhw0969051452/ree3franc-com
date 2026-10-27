import { Helmet } from "react-helmet-async";
import { PageShell } from "@/components/PageShell";
import { useLocale } from "@/contexts/LocaleContext";
import { pageCopy } from "@/lib/pageCopy";

export default function RootLandingPage() {
  const { locale } = useLocale();
  const copy = pageCopy(locale);
  return (
    <PageShell hideSoundButton>
      <Helmet>
        <title>{copy.homeTitle}</title>
        <meta name="description" content={copy.homeIntro} />
        <script type="application/ld+json">{JSON.stringify({ "@context": "https://schema.org", "@type": "WebPage", name: copy.homeTitle, description: copy.homeIntro, inLanguage: locale, url: "https://animeofficiel.com/" })}</script>
      </Helmet>
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6">
        <h1 className="sr-only">{copy.homeTitle}</h1>
      </main>
    </PageShell>
  );
}
