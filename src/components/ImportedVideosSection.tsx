import { useState } from 'react';
import { Link } from 'react-router-dom';
import { buildYouTubeEmbedUrl } from '@/lib/youtubeEmbed';
import type { DailyImportedVideo } from '@/lib/dailyCatalogue';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import AutoRail from '@/components/news/AutoRail';
import '@/components/news/ActusShowcase.css';
import './ImportedVideosSection.css';
import { useLocale } from '@/contexts/LocaleContext';
import { importedVideoText } from '@/lib/importedVideosI18n';

export default function ImportedVideosSection({ videos, heading, title, limit = 8, allHref, allLabel }: {
  videos: DailyImportedVideo[];
  heading: 'trailers' | 'vertical';
  title?: string;
  limit?: number | null;
  allHref?: string;
  allLabel?: string;
}) {
  const { locale } = useLocale();
  const text = importedVideoText(locale);
  const sectionHeading = title || (heading === 'trailers' ? text.trailers : text.vertical);
  const [selected, setSelected] = useState<DailyImportedVideo | null>(null);
  const rail = heading === 'trailers';
  const shown = limit === null ? videos : videos.slice(0, limit);

  const card = (video: DailyImportedVideo) => (
    <article key={video.id} className="news-publication-card theme-panel-surface imported-video-card overflow-hidden rounded-lg border border-border text-foreground">
      <button
        type="button"
        onClick={() => setSelected(video)}
        className="block w-full text-left"
        aria-label={`${text.play} ${video.title}`}
        data-testid={`imported-video-${video.id}`}
      >
        <span className="imported-video-media block w-full overflow-hidden bg-black/50">
          <img src={video.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover" />
        </span>
        <span className="block space-y-1 p-3">
          <span className="line-clamp-2 block text-sm font-bold">{video.title}</span>
          <span className="line-clamp-1 block text-xs opacity-75">{video.platform}{video.workTitle !== video.title ? ` · ${video.workTitle}` : ''}</span>
          {video.published && Number.isFinite(Date.parse(video.published)) && (
            <time className="block text-xs opacity-70" dateTime={video.published}>{new Date(video.published).toLocaleDateString(locale)}</time>
          )}
        </span>
      </button>
    </article>
  );
  return (
    <section className="glass3d-panel glass3d-surface space-y-4 rounded-3xl p-4 sm:p-6" aria-label={sectionHeading} data-testid="imported-videos-section">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-black sm:text-2xl">{sectionHeading}</h2>
        {allHref && <Button asChild variant="glass" className="capture-pill">
          <Link to={allHref}>{allLabel || text.all}</Link>
        </Button>}
      </header>
      {shown.length ? (
        rail ? (
          <AutoRail className="imported-videos-rail" speed={0.45} testId="imported-videos-rail">
            {shown.map(video => card(video))}
          </AutoRail>
        ) : (
          <div className="news-compact-grid imported-videos-grid">
            {shown.map(video => card(video))}
          </div>
        )
      ) : <p className="text-sm opacity-80">{text.empty}</p>}

      <Dialog open={Boolean(selected)} onOpenChange={open => { if (!open) setSelected(null); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
          <DialogTitle>{selected?.title}</DialogTitle>
          <DialogDescription>{selected?.platform}{selected?.workTitle ? ` · ${selected.workTitle}` : ''}</DialogDescription>
          {selected && (
            <div
              className={`mx-auto overflow-hidden rounded-2xl bg-black ${selected.orientation === 'vertical' ? 'aspect-[9/16] max-h-[70dvh]' : 'aspect-video w-full'}`}
              style={selected.orientation === 'vertical' ? { width: 'min(82vw, 39.375dvh, 405px)' } : undefined}
            >
              <iframe
                title={selected.title}
                src={buildYouTubeEmbedUrl(selected.id, { autoplay: true, muted: false, controls: true, playsInline: true })}
                className="h-full w-full border-0"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
