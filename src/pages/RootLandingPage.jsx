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
        <div className="flex max-w-5xl flex-col items-start gap-3">
          <h1 className="landing-glass-control landing-glass-control--title font-display text-3xl font-black sm:text-5xl">
            <span className="shop-rgb-text">{copy.homeTitle}</span>
          </h1>
          <p className="landing-glass-control landing-glass-control--intro max-w-3xl text-sm font-semibold leading-6 sm:text-base">
            <span className="shop-rgb-text">{copy.homeIntro}</span>
          </p>
        </div>
      </main>
    </PageShell>
  );
}
