import { useState } from 'react';
import { Link } from 'react-router-dom';
import { buildYouTubeEmbedUrl } from '@/lib/youtubeEmbed';
import type { DailyImportedVideo } from '@/lib/dailyCatalogue';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useLocale } from '@/contexts/LocaleContext';
import { importedVideoText } from '@/lib/importedVideosI18n';

export default function ImportedVideosSection({ videos, heading, limit = 8, allHref }: {
  videos: DailyImportedVideo[];
  heading: 'trailers' | 'vertical';
  limit?: number | null;
  allHref?: string;
}) {
  const { locale } = useLocale();
  const text = importedVideoText(locale);
  const sectionHeading = heading === 'trailers' ? text.trailers : text.vertical;
  const [selected, setSelected] = useState<DailyImportedVideo | null>(null);
  const shown = limit === null ? videos : videos.slice(0, limit);

  return (
    <section className="glass3d-panel glass3d-surface space-y-4 rounded-3xl p-4 sm:p-6" aria-label={sectionHeading} data-testid="imported-videos-section">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-black sm:text-2xl">{sectionHeading}</h2>
        {allHref && <Button asChild variant="glass" className="capture-pill">
          <Link to={allHref}>{text.all}</Link>
        </Button>}
      </header>
      {shown.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {shown.map(video => (
            <button
              key={video.id}
              type="button"
              onClick={() => setSelected(video)}
              className="glass3d-panel flex h-full flex-col overflow-hidden rounded-2xl bg-white/5 p-2 text-left"
              aria-label={`${text.play} ${video.title}`}
              data-testid={`imported-video-${video.id}`}
            >
              <span className={`block w-full overflow-hidden rounded-xl bg-black/50 ${video.orientation === 'vertical' ? 'aspect-[9/16]' : 'aspect-video'}`}>
                <img
                  src={video.thumbnail}
                  alt=""
                  loading="lazy"
                  className={`h-full w-full ${video.orientation === 'vertical' ? 'object-contain' : 'object-cover'}`}
                />
              </span>
              <span className="mt-2 line-clamp-2 text-sm font-bold">{video.title}</span>
              <span className="mt-1 line-clamp-1 text-xs opacity-75">{video.platform}{video.workTitle !== video.title ? ` · ${video.workTitle}` : ''}</span>
              {video.published && Number.isFinite(Date.parse(video.published)) && (
                <time className="mt-1 text-xs opacity-70" dateTime={video.published}>
                  {new Date(video.published).toLocaleDateString(locale)}
                </time>
              )}
            </button>
          ))}
        </div>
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
