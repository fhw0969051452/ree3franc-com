import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Images, LayoutGrid, Loader2, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useLocale } from '@/contexts/LocaleContext';
import PosterCoverflow from '@/components/PosterCoverflow';
import { translateFree } from '@/lib/freeTranslate';
import YouTubeEmbed from '@/components/YouTubeEmbed';
import { cleanSynopsis, importedVersion, PRESENTATION_LABELS, preloadImages, titleImages, titleName, titleTrailerId, type TrailerTitle } from '@/lib/trailerPresentation';
import './TrailerPresentation.css';
import TrailerVersionChips, { useTrailerVersions } from '@/components/TrailerVersionChips';
import { useMediaPreferences } from '@/lib/premiumMediaPrefs';
import { CrossfadeMedia } from '@/components/CrossfadeMedia';
import { MediaPreferenceControls } from '@/components/MediaPreferenceControls';
import { useVariedDiscoveryCards } from '@/lib/carouselVariety';

const PLAYER_LABELS: Record<string, [string, string, string]> = {
 fr:['VO sous-titrée','Version doublée','Bande-annonce indisponible'], en:['Original + subtitles','Dubbed version','Trailer unavailable'],
 es:['VO subtitulada','Versión doblada','Tráiler no disponible'], de:['OV mit Untertiteln','Synchronfassung','Trailer nicht verfügbar'],
 it:['VO sottotitolata','Versione doppiata','Trailer non disponibile'], pt:['VO legendada','Versão dublada','Trailer indisponível'],
 ja:['原語・字幕','吹替版','予告編なし'], zh:['原声字幕','配音版','暂无预告片'], ko:['원어 자막','더빙판','예고편 없음'],
 ar:['نسخة أصلية مترجمة','نسخة مدبلجة','الإعلان غير متاح'], hi:['मूल + उपशीर्षक','डब संस्करण','ट्रेलर उपलब्ध नहीं'],
 ru:['Оригинал с субтитрами','Дубляж','Трейлер недоступен'], tr:['Orijinal altyazılı','Dublajlı','Fragman yok'],
 nl:['Origineel ondertiteld','Nagesynchroniseerd','Trailer niet beschikbaar'], pl:['Oryginał z napisami','Dubbing','Brak zwiastuna'],
 id:['Asli + subtitle','Sulih suara','Trailer tidak tersedia'], th:['เสียงต้นฉบับ+ซับ','พากย์','ไม่มีตัวอย่าง'], vi:['Bản gốc phụ đề','Lồng tiếng','Không có trailer'],
};

/** Inline trailer player resizable from its edges (no visible handle icon). */
function PresentationPlayer({ item, locale }: { item: TrailerTitle; locale: string }) {
 const pl = PLAYER_LABELS[locale] || PLAYER_LABELS.fr;
 const trailerId = titleTrailerId(item);
 const [dub, setDub] = useState(false);
 const [failed, setFailed] = useState(false);
 const [picked, setPicked] = useState<string>();
 const versions = useTrailerVersions(titleName(item));
 const [size, setSize] = useState<{ w: number | null; h: number }>(() => { try { return JSON.parse(localStorage.getItem('central20158.presentation.player') || '') ; } catch { return { w: null, h: 320 }; } });
 const box = useRef<HTMLDivElement>(null);
 const lang = locale.split('-')[0];
 useEffect(() => { setFailed(false); setPicked(undefined); setDub(Boolean(importedVersion(item, lang)) && lang !== 'en'); }, [item.id, lang]);
 const start = (edge: 'e'|'s'|'se') => (e: RPointerEvent<HTMLDivElement>) => {
  e.preventDefault(); e.stopPropagation(); 
  const r = box.current!.getBoundingClientRect(); const x0 = e.clientX, y0 = e.clientY; let next = { w: r.width as number | null, h: r.height };
  const move = (ev: PointerEvent) => { next = { w: edge === 's' ? r.width : Math.max(260, Math.min(window.innerWidth - 32, r.width + ev.clientX - x0)), h: edge === 'e' ? r.height : Math.max(160, Math.min(window.innerHeight - 80, r.height + ev.clientY - y0)) }; setSize(next); };
  const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); try { localStorage.setItem('central20158.presentation.player', JSON.stringify(next)); } catch { /* optional */ } };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
 };
 const dubId = importedVersion(item, lang);
 const videoId = picked || (dub ? dubId : trailerId);
 const active = Boolean(videoId && !failed);
 if (!trailerId && !dubId && !versions.versions.length && !versions.platforms.length) return null;
 return <div className="space-y-2" data-testid="presentation-player">
  <div className="raised-pill-rail flex gap-2 p-1" role="group">
   <Button variant="glass" size="sm" className="capture-pill flex-1" aria-pressed={!picked && !dub} disabled={!trailerId} onClick={() => { setFailed(false); setPicked(undefined); setDub(false); }} data-testid="presentation-player-vo">{pl[0]}</Button>
   <Button variant="glass" size="sm" className="capture-pill flex-1" aria-pressed={!picked && dub} disabled={!dubId} onClick={() => { setFailed(false); setPicked(undefined); setDub(true); }} data-testid="presentation-player-dub">{pl[1]}</Button>
  </div>
  <TrailerVersionChips data={versions} current={picked} onPick={id => { setFailed(false); setPicked(id); }} />
  <div ref={box} className="trailer-inline-player" style={{ width: size.w ?? undefined, height: size.h }}>
   {active ? <YouTubeEmbed key={`${item.id}-${dub}-${lang}-${picked ?? ''}`} videoId={videoId} captionLang={dub || picked ? undefined : lang} autoplay={false} muted={false} hideControls={false} onUnavailable={() => setFailed(true)} title={titleName(item)} />
    : <div className="flex h-full items-center justify-center text-sm opacity-70" data-testid="presentation-player-inactive"><Play className="h-6 w-6" /></div>}
   <div className="trailer-resize trailer-resize-e" onPointerDown={start('e')} aria-hidden />
   <div className="trailer-resize trailer-resize-s" onPointerDown={start('s')} aria-hidden />
   <div className="trailer-resize trailer-resize-se" onPointerDown={start('se')} aria-hidden />
  </div>
 </div>;
}

export default function TrailerPresentation({ items: sourceItems, scope, anime = true, onSelect, children }: {
 items: TrailerTitle[]; scope: string; anime?: boolean; onSelect?: (item: any) => void; children?: ReactNode;
}) {
 const { locale } = useLocale();
 const items = useVariedDiscoveryCards(sourceItems, `synopsis:${scope}`);
 const mediaPreferences = useMediaPreferences();
 const labels = PRESENTATION_LABELS[locale] || PRESENTATION_LABELS.fr;
 const [mode, setMode] = useState<'selection'|'synopsis'>(() => { try { return localStorage.getItem(`central20158.presentation.${scope}`) === 'synopsis' ? 'synopsis' : 'selection'; } catch { return 'selection'; } });
 const [index, setIndex] = useState(0);
 const [imageIndex, setImageIndex] = useState(0);
 const [images, setImages] = useState<string[]>([]);
 const [loading, setLoading] = useState(false);
 const [paused, setPaused] = useState(false);
 const [hovered, setHovered] = useState(false);
 const [description, setDescription] = useState('');
 const current = items[index % Math.max(1, items.length)];
 const synopsis = cleanSynopsis(current?.description);
 useEffect(() => {
   if (mode !== 'synopsis' || !current) return;
   let live = true; setLoading(true); setImages([]); setImageIndex(0);
   void titleImages(current, anime).then(result => { if (live) { preloadImages(result); setImages(result); setLoading(false); } });
   const next = items[(index + 1) % items.length];
   if (next && next !== current) void titleImages(next, anime).then(preloadImages);
   return () => { live = false; };
 }, [current?.id, mode, anime]);
 useEffect(() => {
   let live = true; setDescription(synopsis);
   if (mode === 'synopsis' && synopsis) void translateFree([synopsis], locale).then(result => { if(live) setDescription(result[synopsis] || synopsis); }).catch(() => {});
   return () => { live = false; };
 }, [synopsis, locale, mode]);
 useEffect(() => {
   if (mediaPreferences.tranquil || mode !== 'synopsis' || paused || hovered || loading || !items.length) return;
   const timer = setInterval(() => {
     if (imageIndex + 1 < images.length) setImageIndex(i => i + 1);
     else { setImageIndex(0); setIndex(i => (i + 1) % items.length); }
   }, images.length > 1 ? 3000 : 8000);
   return () => clearInterval(timer);
 }, [mode, paused, hovered, loading, imageIndex, images.length, items.length, mediaPreferences.tranquil]);
 const changeMode = (next: 'selection'|'synopsis') => { setMode(next); try { localStorage.setItem(`central20158.presentation.${scope}`,next); } catch { /* Optional persistence. */ } };
 const navigate = (step: number) => { setIndex(i => (i + step + items.length) % items.length); setImageIndex(0); };
 return <div className="trailer-presentation mb-6" data-testid={`trailer-presentation-${scope}`}>
   <div className="mb-3 flex justify-end">
    <Popover><PopoverTrigger asChild><Button variant="glass" size="icon" className="chrome-rgb-pill rgb-color-exclusion" aria-label={labels[0]} title={labels[0]} data-testid={`trailer-modes-${scope}`}><Images className="h-5 w-5" /></Button></PopoverTrigger>
     <PopoverContent align="end" className="z-[100] w-64"><div className="raised-pill-rail flex gap-2 p-2" role="group" aria-label={labels[0]}>
      {(['selection','synopsis'] as const).map((value,i) => <Button key={value} variant="glass" className="capture-pill flex-1 gap-1" aria-pressed={mode===value} onClick={() => changeMode(value)} data-testid={`trailer-mode-${scope}-${value}`}>{i===0?<LayoutGrid className="h-4 w-4"/>:<BookOpen className="h-4 w-4"/>}<span className="capture-pill-text">{i===0?labels[1]:labels[0]}</span></Button>)}
     </div></PopoverContent>
    </Popover>
   </div>
   {mode === 'selection' ? children || <PosterCoverflow items={items} onSelect={onSelect}/> : current && <section className="trailer-synopsis px-3 py-5 sm:px-6" data-testid={`trailer-synopsis-${scope}`} onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)} onFocusCapture={()=>setHovered(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setHovered(false);}}>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
     <div className="min-w-0"><h2 className="upcoming-static-text text-xl font-bold sm:text-2xl">{titleName(current)}</h2><p className="upcoming-static-text text-sm">{[current.format,current.year || current.seasonYear,...(current.genres || [])].filter(Boolean).join(' · ')}</p></div>
     <div className="flex items-center gap-2"><span className="text-xs">{index%items.length+1} / {items.length}</span>
      <Button variant="glass" size="icon" title={labels[3]} aria-label={labels[3]} onClick={()=>navigate(-1)}><ChevronLeft className="h-4 w-4"/></Button>
      <Button variant="glass" size="icon" title={paused?labels[5]:labels[6]} aria-label={paused?labels[5]:labels[6]} aria-pressed={paused} onClick={()=>setPaused(p=>!p)}>{paused?<Play className="h-4 w-4"/>:<Pause className="h-4 w-4"/>}</Button>
      <Button variant="glass" size="icon" title={labels[4]} aria-label={labels[4]} onClick={()=>navigate(1)}><ChevronRight className="h-4 w-4"/></Button>
     </div>
    </div>
    <div className="grid items-start gap-6 lg:grid-cols-2">
     <div className="min-w-0 space-y-3" aria-label={labels[10]}>
      {loading?<div className="flex aspect-video items-center justify-center"><Loader2 className="h-6 w-6 animate-spin" aria-label={labels[10]}/></div>:images.length?<><div className="relative aspect-video"><CrossfadeMedia id={images[imageIndex%images.length]} kind="image" src={images[imageIndex%images.length]} className="trailer-gallery-main" alt={`${titleName(current)} · ${imageIndex+1}`} /></div><div className="trailer-gallery-strip">{images.map((url,i)=><Button key={url} variant="ghost" aria-label={`${labels[10]} ${i+1}`} aria-pressed={imageIndex===i} onClick={()=>{setImageIndex(i);setPaused(true);}}><img className="trailer-gallery-thumb" src={url} alt={`${titleName(current)} · ${i+1}`} loading="lazy" draggable={false}/></Button>)}</div><p className="text-xs">{imageIndex+1} / {images.length}</p><MediaPreferenceControls mediaId={images[imageIndex%images.length]} image /></>:<p>{labels[8]}</p>}
     </div>
     <div className="min-w-0"><PresentationPlayer item={current} locale={locale}/><div className="mt-4"/><p className="upcoming-static-text whitespace-pre-line text-sm leading-relaxed sm:text-base" data-testid="trailer-full-synopsis">{description}</p>{onSelect && <Button variant="glass" className="chrome-rgb-pill mt-5 gap-2" onClick={()=>onSelect(current)}><Play className="h-4 w-4"/>{labels[7]}</Button>}</div>
    </div>
   </section>}
 </div>;
}
