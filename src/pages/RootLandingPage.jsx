import { Helmet } from "react-helmet-async";
import { PageShell } from "@/components/PageShell";
import { useLocale } from "@/contexts/LocaleContext";
import { pageCopy } from "@/lib/pageCopy";

export default function RootLandingPage() {
  const { locale } = useLocale();
  const copy = pageCopy(locale);
  return (
    <PageShell>
      <Helmet>
        <title>{copy.homeTitle}</title>
        <meta name="description" content={copy.homeIntro} />
        <script type="application/ld+json">{JSON.stringify({ "@context": "https://schema.org", "@type": "WebPage", name: copy.homeTitle, description: copy.homeIntro, inLanguage: locale, url: "https://ree3franc.com/" })}</script>
      </Helmet>
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6">
        <h1 className="shop-rgb-text max-w-5xl font-display text-4xl font-black sm:text-6xl">{copy.homeTitle}</h1>
        <p className="mt-5 max-w-3xl rounded-2xl text-base font-semibold leading-8 text-foreground [text-shadow:0_2px_8px_hsl(0_0%_0%/0.9)] sm:text-lg">{copy.homeIntro}</p>
      </main>
    </PageShell>
  );
}
