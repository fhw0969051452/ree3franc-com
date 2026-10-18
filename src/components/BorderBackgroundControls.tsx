import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Pause, Play, ImagePlus, Minus, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/contexts/LocaleContext';
import { BORDER_EVENT, getBorderImages, getBorderSettings, saveBorderSettings } from '@/lib/borderBackgrounds';

export function BorderBackgroundControls({ shrinkImage }: { shrinkImage: (file: File) => Promise<string> }) {
  const { locale } = useLocale();
  const [, refresh] = useState(0);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const settings = getBorderSettings(locale);
  useEffect(() => {
    const sync = () => refresh(value => value + 1);
    window.addEventListener(BORDER_EVENT, sync);
    return () => window.removeEventListener(BORDER_EVENT, sync);
  }, []);
  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    setError('');
    for (const file of files) {
      try {
        const url = await shrinkImage(file);
        const current = getBorderSettings(locale);
        if (!saveBorderSettings(locale, { images: [...current.images, { id: `custom-border-${crypto.randomUUID()}`, label: file.name, url }] })) {
          setError('Stockage plein : retirez une image.');
          break;
        }
      } catch { setError('Image illisible.'); }
    }
  };
  return <section className="mb-4 border-t border-border pt-4" data-testid="border-background-controls">
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <h2 className="mr-auto text-sm text-foreground">Bordures en transparence</h2>
      <Button variant="outline" size="sm" aria-pressed={!settings.playing} onClick={() => saveBorderSettings(locale, { playing: !settings.playing })} data-testid="border-background-playback" aria-label={settings.playing ? 'Pause' : 'Lecture'} title={settings.playing ? 'Pause' : 'Lecture'}>
        {settings.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </Button>
      <Button variant="outline" size="sm" onClick={() => input.current?.click()}><ImagePlus className="mr-2 h-4 w-4" />Ajouter des images</Button>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={upload} data-testid="border-background-upload" />
    </div>
    {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
    <div className="flex gap-3 overflow-x-auto pb-2">
      {getBorderImages(locale).map(image => {
        const enabled = !settings.removed.includes(image.id);
        return <div key={image.id} className="w-36 shrink-0 overflow-hidden rounded-lg border border-border">
          <img src={image.url} alt={image.label} className="aspect-video w-full object-contain" />
          <div className="flex items-center justify-between p-1">
            <Button variant="ghost" size="sm" aria-label={`${enabled ? 'Retirer' : 'Ajouter'} ${image.label}`} aria-pressed={enabled} onClick={() => saveBorderSettings(locale, { removed: enabled ? [...settings.removed, image.id] : settings.removed.filter(id => id !== image.id) })}>
              {enabled ? <Minus className="mr-1 h-3 w-3" /> : <Plus className="mr-1 h-3 w-3" />}{enabled ? 'Retirer' : 'Ajouter'}
            </Button>
            {image.id.startsWith('custom-') && <Button variant="ghost" size="icon" aria-label={`Supprimer ${image.label}`} onClick={() => saveBorderSettings(locale, { images: settings.images.filter(item => item.id !== image.id), removed: settings.removed.filter(id => id !== image.id) })}><Trash2 className="h-4 w-4" /></Button>}
          </div>
        </div>;
      })}
    </div>
  </section>;
}