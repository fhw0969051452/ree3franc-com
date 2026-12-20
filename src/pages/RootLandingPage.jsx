import { PageShell } from "@/components/PageShell";
import { useLocale } from "@/contexts/LocaleContext";
import { pageCopy } from "@/lib/pageCopy";
import { SITE_BRAND } from "@/lib/seoI18n";

export default function RootLandingPage() {
  const { locale } = useLocale();
  const copy = pageCopy(locale);
  return (
    <PageShell hideSoundButton>
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6">
        <h1 className="mb-4 text-center font-display text-3xl font-black tracking-tight sm:text-4xl">
          {SITE_BRAND} · {copy.homeTitle}
        </h1>
      </main>
    </PageShell>
  );
}
