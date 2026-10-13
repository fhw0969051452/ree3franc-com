import { useSlideshowVisibility } from '@/lib/slideshowVisibility';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { PanelLeftOpen, Maximize2, Minimize2, EyeOff, Pin, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/contexts/LocaleContext';
import { BORDER_EVENT, getBorderImages, getBorderSettings, saveBorderSettings, type BorderImage } from '@/lib/borderBackgrounds';
import { DEFAULT_BACKGROUND_VIDEO_ID, getBackgroundVideoSequence, getStoredBackgroundVideoId } from '@/lib/backgroundVideos';
import { getForegroundCursor, setForegroundCursor, useForegroundBanner } from '@/lib/foregroundBanner';
import { SOUND_PRIORITY, useSiteVideoRef } from '@/lib/siteSound';
import './BorderBackground.css';
import { useMediaPreferences } from '@/lib/premiumMediaPrefs';

export function BorderBackground() {
  const videoRef = useSiteVideoRef(SOUND_PRIORITY.ribbon);
  const preferences = useMediaPreferences();
  const { border: borderHidden } = useSlideshowVisibility();
  const { locale } = useLocale();
  const { pathname } = useLocation();
  const { hidden: bannerHidden } = useForegroundBanner();
  const [revision, setRevision] = useState(0);
  const [index, setIndex] = useState(0);
  const settings = getBorderSettings(locale);
  // Bannière d'avant-plan masquée : le ruban reprend sa séquence d'images et de vidéos.
  const takeOver = bannerHidden && getStoredBackgroundVideoId(pathname) === DEFAULT_BACKGROUND_VIDEO_ID;
  const foreground: BorderImage[] = takeOver
    ? getBackgroundVideoSequence(DEFAULT_BACKGROUND_VIDEO_ID, locale).filter(item => item.mediaType !== 'image').map(item => ({ id: `fg-${item.id}`, url: item.url, label: item.label, mediaType: 'video' as const }))
    : [];
  const images = foreground.length ? foreground : getBorderImages(locale).filter(image => !settings.removed.includes(image.id));
  useEffect(() => {
    const sync = () => setRevision(value => value + 1);
    window.addEventListener(BORDER_EVENT, sync);
    return () => window.removeEventListener(BORDER_EVENT, sync);
  }, []);
  useEffect(() => { setIndex(0); }, [locale]);
  // Entrée ou sortie de la reprise : partir de la position de la bannière, sinon du début.
  useEffect(() => { setIndex(foreground.length ? getForegroundCursor() % foreground.length : 0); }, [foreground.length > 0]);
  useEffect(() => { if (foreground.length) setForegroundCursor(index); }, [index, foreground.length > 0]);
  const image = images[index % images.length];
  const canAdvance = !preferences.tranquil && settings.playing && !settings.pinned && settings.mode !== 'hidden' && images.length > 1;
  const advance = () => setIndex(value => (value + 1) % images.length);
  // Les images changent au bout de 10 s ; une vidéo est lue en entier avant la suivante.
  useEffect(() => {
    if (!canAdvance || image?.mediaType === 'video') return;
    const timer = window.setTimeout(advance, 10000);
    return () => window.clearTimeout(timer);
  }, [canAdvance, image?.id, index, images.length, revision]);
  if (!image || borderHidden) return null;
  const french = locale === 'fr';
  const moving = settings.playing && !settings.pinned && !preferences.tranquil;
  const layer = (
    <div className="border-background-layer" data-mode={settings.mode} data-testid="border-background-layer" aria-hidden="true">
      {settings.mode !== 'hidden' && <div className="border-background-frame soft-interior-frame">
        <div className="border-background-ribbon" data-playing={moving}>
          <div className="border-background-tile">
            {image.mediaType === 'video'
              ? <div className="border-background-video-frame soft-interior-frame" data-testid="border-background-video-frame"><video key={image.url} ref={videoRef} src={image.url} className="border-background-image" data-testid="border-background-image" autoPlay muted loop={!canAdvance} onEnded={() => { if (canAdvance) advance(); }} onError={() => { if (images.length > 1) advance(); }} playsInline preload="auto" /><div className="central-slideshow-glass" aria-hidden="true" /></div>
              : <img src={image.url} alt="" className="border-background-image" data-testid="border-background-image" />}
          </div>
        </div>
      </div>}
    </div>
  );
  return <>
    {settings.mode === 'front' ? createPortal(layer, document.body) : layer}
  </>;
}

export function BorderModeButtons() {
  const { locale } = useLocale();
  const [, setRevision] = useState(0);
  useEffect(() => {
    const sync = () => setRevision(value => value + 1);
    window.addEventListener(BORDER_EVENT, sync);
    return () => window.removeEventListener(BORDER_EVENT, sync);
  }, []);
  const settings = getBorderSettings(locale);
  const french = locale === 'fr';
  return <div className="border-background-toolbar-inline flex flex-wrap gap-1.5" role="toolbar" aria-label={french ? 'Ruban de bordure' : 'Border ribbon'} data-testid="border-background-toolbar">
      <Button variant="ghost" size="icon" title={french ? 'Afficher le fond' : 'Show background'} aria-label={french ? 'Afficher le fond' : 'Show background'} aria-pressed={settings.mode === 'edges'} onClick={() => saveBorderSettings(locale, { mode: 'edges' })}><PanelLeftOpen className="h-4 w-4" /></Button>
      <Button variant="ghost" size="icon" title={french ? 'Afficher devant' : 'Show in front'} aria-label={french ? 'Afficher devant' : 'Show in front'} aria-pressed={settings.mode === 'front'} onClick={() => saveBorderSettings(locale, { mode: 'front' })}><Maximize2 className="h-4 w-4" /></Button>
      <Button variant="ghost" size="icon" title={french ? 'Réduire' : 'Minimize'} aria-label={french ? 'Réduire' : 'Minimize'} aria-pressed={settings.mode === 'minimized'} onClick={() => saveBorderSettings(locale, { mode: 'minimized' })}><Minimize2 className="h-4 w-4" /></Button>
      <Button variant="ghost" size="icon" title={french ? 'Masquer' : 'Hide'} aria-label={french ? 'Masquer' : 'Hide'} onClick={() => saveBorderSettings(locale, { mode: 'hidden' })}><EyeOff className="h-4 w-4" /></Button>
      <Button variant="ghost" size="icon" title={french ? 'Garder cette vue' : 'Keep this view'} aria-label={french ? 'Garder cette vue' : 'Keep this view'} aria-pressed={settings.pinned} onClick={() => saveBorderSettings(locale, { pinned: !settings.pinned })}><Pin className="h-4 w-4" /></Button>
      <Button variant="ghost" size="icon" title={settings.playing ? 'Pause' : (french ? 'Lecture' : 'Play')} aria-label={settings.playing ? 'Pause' : (french ? 'Lecture' : 'Play')} aria-pressed={!settings.playing} onClick={() => saveBorderSettings(locale, { playing: !settings.playing })}>{settings.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Button>
    </div>;
}
