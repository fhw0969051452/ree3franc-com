import { useEffect, useState } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { BORDER_EVENT, getBorderImages, getBorderSettings } from '@/lib/borderBackgrounds';
import './BorderBackground.css';

export function BorderBackground() {
  const { locale } = useLocale();
  const [revision, setRevision] = useState(0);
  const [index, setIndex] = useState(0);
  const settings = getBorderSettings(locale);
  const images = getBorderImages(locale).filter(image => !settings.removed.includes(image.id));
  useEffect(() => {
    const sync = () => setRevision(value => value + 1);
    window.addEventListener(BORDER_EVENT, sync);
    return () => window.removeEventListener(BORDER_EVENT, sync);
  }, []);
  useEffect(() => { setIndex(0); }, [locale]);
  useEffect(() => {
    if (!settings.playing || images.length < 2) return;
    const timer = window.setInterval(() => setIndex(value => (value + 1) % images.length), 20000);
    return () => window.clearInterval(timer);
  }, [locale, settings.playing, images.length, revision]);
  const image = images[index % images.length];
  if (!image) return null;
  return <div className="border-background-layer" data-testid="border-background-layer" aria-hidden="true">
    <img key={image.id} src={image.url} alt="" className="border-background-image" data-direction={index % 2 ? 'down' : 'up'} data-playing={settings.playing} data-testid="border-background-image" />
  </div>;
}