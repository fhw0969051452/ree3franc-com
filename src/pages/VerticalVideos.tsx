import { useMemo } from 'react';
import { PageShell } from '@/components/PageShell';
import ImportedVideosSection from '@/components/ImportedVideosSection';
import { dailyTrailerVideos, dailyVerticalVideos, useDailyCatalogue } from '@/lib/dailyCatalogue';
import { importedVideoText } from '@/lib/importedVideosI18n';
import { useLocale } from '@/contexts/LocaleContext';

export default function VerticalVideos() {
  const { locale } = useLocale();
  const text = importedVideoText(locale);
  const daily = useDailyCatalogue();
  const trailers = useMemo(() => dailyTrailerVideos(daily), [daily]);
  const vertical = useMemo(() => dailyVerticalVideos(daily), [daily]);

  return (
    <PageShell className="min-h-screen pb-20">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 md:px-8" data-testid="imported-videos-page">
        <header className="glass3d-panel glass3d-surface rounded-3xl p-6 text-white sm:p-8">
          <p className="text-sm font-bold uppercase tracking-[0.18em] opacity-75">{text.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-black md:text-5xl">{text.title}</h1>
          <p className="mt-3 max-w-3xl text-sm opacity-85 sm:text-base">{text.description}</p>
        </header>
        <ImportedVideosSection videos={trailers} heading="trailers" limit={null} />
        <ImportedVideosSection videos={vertical} heading="vertical" limit={null} />
      </div>
    </PageShell>
  );
}
