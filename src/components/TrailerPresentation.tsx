import { useEffect, useState, type ReactNode } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Images, LayoutGrid, Loader2, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useLocale } from '@/contexts/LocaleContext';
import PosterCoverflow from '@/components/PosterCoverflow';
import { translateFree } from '@/lib/freeTranslate';
import { cleanSynopsis, PRESENTATION_LABELS, titleImages, titleName, type TrailerTitle } from '@/lib/trailerPresentation';
import './TrailerPresentation.css';

export default function TrailerPresentation({ items, scope, anime = true, onSelect, children }: {
 items: TrailerTitle[]; scope: string; anime?: boolean; onSelect?: (item: any) => void; children?: ReactNode;
}) {
 const { locale } = useLocale();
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
   void titleImages(current, anime).then(result => { if (live) { setImages(result); setLoading(false); } });
   return () => { live = false; };
 }, [current?.id, mode, anime]);
 useEffect(() => {
   let live = true; setDescription(synopsis);
   if (mode === 'synopsis' && synopsis) void translateFree([synopsis], locale).then(result => { if(live) setDescription(result[synopsis] || synopsis); }).catch(() => {});
   return () => { live = false; };
 }, [synopsis, locale, mode]);
 useEffect(() => {
   if (mode !== 'synopsis' || paused || hovered || loading || !items.length) return;
   const timer = setInterval(() => {
     if (imageIndex + 1 < images.length) setImageIndex(i => i + 1);
     else { setImageIndex(0); setIndex(i => (i + 1) % items.length); }
   }, images.length > 1 ? 4500 : 14000);
   return () => clearInterval(timer);
 }, [mode, paused, hovered, loading, imageIndex, images.length, items.length]);
 const changeMode = (next: 'selection'|'synopsis') => { setMode(next); try { localStorage.setItem(`central20158.presentation.${scope}`,next); } catch { /* Optional persistence. */ } };
 const navigate = (step: number) => { setIndex(i => (i + step + items.length) % items.length); setImageIndex(0); };
 return <div className="trailer-presentation mb-6" data-testid={`trailer-presentation-${scope}`}>
   <div className="mb-3 flex justify-end">
    <Popover><PopoverTrigger asChild><Button variant="glass" size="icon" className="chrome-rgb-pill rgb-color-exclusion" aria-label={labels[0]} title={labels[0]} data-testid={`trailer-modes-${scope}`}><Images className="h-5 w-5" /></Button></PopoverTrigger>
     <PopoverContent align="end" className="z-[100] w-64"><div className="raised-pill-rail flex gap-2 p-2" role="group" aria-label={labels[0]}>
      {(['selection','synopsis'] as const).map((value,i) => <Button key={value} variant="glass" className="capture-pill flex-1 gap-1" aria-pressed={mode===value} onClick={() => changeMode(value)} data-testid={`trailer-mode-${scope}-${value}`}>{i===0?<LayoutGrid className="h-4 w-4"/>:<BookOpen className="h-4 w-4"/>}<span className="capture-pill-text">{labels[i+1]}</span></Button>)}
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
      {loading?<div className="flex aspect-video items-center justify-center"><Loader2 className="h-6 w-6 animate-spin" aria-label={labels[10]}/></div>:images.length?<><img className="trailer-gallery-main" src={images[imageIndex%images.length]} alt={`${titleName(current)} · ${imageIndex+1}`} draggable={false}/><div className="trailer-gallery-strip">{images.map((url,i)=><Button key={url} variant="ghost" aria-label={`${labels[10]} ${i+1}`} aria-pressed={imageIndex===i} onClick={()=>{setImageIndex(i);setPaused(true);}}><img className="trailer-gallery-thumb" src={url} alt={`${titleName(current)} · ${i+1}`} loading="lazy" draggable={false}/></Button>)}</div><p className="text-xs">{imageIndex+1} / {images.length}</p></>:<p>{labels[8]}</p>}
     </div>
     <div className="min-w-0"><h3 className="upcoming-static-text mb-3 text-base font-semibold">{labels[2]}</h3><p className="upcoming-static-text whitespace-pre-line text-sm leading-relaxed sm:text-base" data-testid="trailer-full-synopsis">{description || labels[9]}</p>{onSelect && <Button variant="glass" className="chrome-rgb-pill mt-5 gap-2" onClick={()=>onSelect(current)}><Play className="h-4 w-4"/>{labels[7]}</Button>}</div>
    </div>
   </section>}
 </div>;
}
