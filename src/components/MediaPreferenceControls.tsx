import { BookOpen, Focus, MoveHorizontal, MoveVertical, Blend, GalleryHorizontal, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/contexts/LocaleContext';
import { premiumText } from '@/lib/premiumUiI18n';
import { menuText } from '@/lib/menuI18n';
import { saveMediaFocal, saveMediaPreferences, useMediaPreferences } from '@/lib/premiumMediaPrefs';

export function MediaPreferenceControls({ mediaId, image }: { mediaId?: string; image?: boolean }) {
  const { locale } = useLocale();
  const prefs = useMediaPreferences();
  const focal = mediaId ? prefs.focal[mediaId] || { x: 50, y: 50 } : { x: 50, y: 50 };
  return <div className="premium-media-controls" data-testid="media-preference-controls">
    <div className="premium-media-actions" role="group">
      <Button variant="ghost" className="capture-pill" aria-pressed={prefs.tranquil} onClick={() => saveMediaPreferences({ tranquil: !prefs.tranquil })} data-testid="quiet-reading-toggle"><BookOpen aria-hidden="true" className="h-4 w-4" /><span className="capture-pill-text">{premiumText(locale, 'tranquil')}</span></Button>
      {(['fade', 'slide'] as const).map(mode => <Button key={mode} variant="ghost" size="icon" className="capture-pill" title={premiumText(locale, mode)} aria-label={premiumText(locale, mode)} aria-pressed={prefs.transition === mode} onClick={() => saveMediaPreferences({ transition: mode })} data-testid={`media-transition-${mode}`}>{mode === 'fade' ? <Blend className="h-4 w-4" /> : <GalleryHorizontal className="h-4 w-4" />}</Button>)}
    </div>
    {image && mediaId && <fieldset className="premium-focal-controls" data-testid="media-focal-controls">
      <legend><Focus aria-hidden="true" className="h-4 w-4" />{premiumText(locale, 'focal')}</legend>
      {(['x','y'] as const).map((axis) => <label key={axis}>{axis === 'x' ? <MoveHorizontal aria-hidden="true" className="h-4 w-4" /> : <MoveVertical aria-hidden="true" className="h-4 w-4" />}<input type="range" min="0" max="100" value={focal[axis]} aria-label={premiumText(locale, axis === 'x' ? 'horizontal' : 'vertical')} onChange={event => saveMediaFocal(mediaId, { ...focal, [axis]: Number(event.target.value) })} /><output>{focal[axis]}%</output></label>)}
      <Button variant="ghost" size="icon" className="capture-pill" title={menuText(locale, 'restorePanel')} aria-label={menuText(locale, 'restorePanel')} onClick={() => saveMediaFocal(mediaId, { x: 50, y: 50 })}><RotateCcw className="h-4 w-4" /></Button>
    </fieldset>}
  </div>;
}