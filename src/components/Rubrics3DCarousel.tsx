import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { CircleDot, GalleryHorizontal, LayoutGrid, Orbit, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/contexts/LocaleContext';
import { premiumText } from '@/lib/premiumUiI18n';
import { decayVelocity, normalizedWheel } from '@/lib/carouselMotion';
import { useIsMobile } from '@/hooks/use-mobile';
import { menuText } from '@/lib/menuI18n';

type Item = { to: string; label: string; icon: LucideIcon };
import { MENU_LAYOUT_KEY, MOBILE_MENU_LAYOUT_KEY, readMenuLayout, type MenuLayout } from '@/lib/menuDefaults';
import { ICON_ONLY_RUBRIC_NAMES } from '@/lib/rubricNames';
export function Rubrics3DCarousel({ items, onPick, isActive }: { items: Item[]; onPick: () => void; isActive: (to: string) => boolean }) {
  const { locale } = useLocale();
  const mobile = useIsMobile();
  const layoutKey = mobile ? MOBILE_MENU_LAYOUT_KEY : MENU_LAYOUT_KEY;
  const rtl = locale === 'ar';
  const [layout, setLayout] = useState<MenuLayout>(() => { try { return readMenuLayout(localStorage.getItem(layoutKey)); } catch { return 'poster'; } });
  useEffect(() => {
    try { setLayout(readMenuLayout(localStorage.getItem(layoutKey))); }
    catch { setLayout('poster'); }
  }, [layoutKey, mobile]);
  const [angle, setAngle] = useState(0);
  const angleRef = useRef(0);
  const [tilt, setTilt] = useState(0);
  const [stageWidth, setStageWidth] = useState(420);
  const [focused, setFocused] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const links = useRef<Array<HTMLAnchorElement | null>>([]);
  const suppressClick = useRef(false);
  const drag = useRef<{ x: number; y: number; a: number; t: number; moved: boolean; velocity: number; last: number; time: number } | null>(null);
  const raf = useRef(0);
  const velocity = useRef(0);
  const step = 360 / Math.max(items.length, 1);
  const baseRadius = Math.max(220, Math.round(items.length * 210 / (2 * Math.PI)));
  const radius = Math.max(baseRadius, stageWidth * .44);
  const scale = Math.min(1.2, Math.max(.55, stageWidth / 780));
  const updateAngle = (value: number) => { angleRef.current = value; setAngle(value); };
  const stop = () => { cancelAnimationFrame(raf.current); raf.current = 0; velocity.current = 0; };
  const glide = (speed: number) => {
    stop();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    velocity.current = speed;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, .05); last = now;
      updateAngle(angleRef.current + velocity.current * dt);
      velocity.current = decayVelocity(velocity.current, dt);
      if (Math.abs(velocity.current) < 2) { raf.current = 0; updateAngle(Math.round(angleRef.current / step) * step); return; }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(([entry]) => setStageWidth(entry.contentRect.width));
    observer.observe(stage);
    const wheel = (event: WheelEvent) => {
      event.preventDefault(); event.stopPropagation();
      if (layout === 'poster') { const d = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX; stage.scrollLeft += normalizedWheel(d, event.deltaMode, stage.clientWidth) * (rtl ? -1 : 1); return; }
      if (layout === 'radial' || layout === 'grid') { stage.scrollTop += normalizedWheel(event.deltaY, event.deltaMode, stage.clientHeight); return; }
      const raw = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      const delta = normalizedWheel(raw, event.deltaMode, stage.clientHeight) * (rtl ? -1 : 1);
      if (!delta) return;
      const change = -delta * .13;
      updateAngle(angleRef.current + change);
      glide(change * 14);
    };
    stage.addEventListener('wheel', wheel, { passive: false });
    return () => { observer.disconnect(); stop(); stage.removeEventListener('wheel', wheel); };
  }, [layout, rtl, step]);
  const chooseLayout = (next: MenuLayout) => { stop(); setLayout(next); try { localStorage.setItem(layoutKey, next); } catch { /* optional */ } };
  const focusItem = (index: number) => {
    if (!items.length) return;
    stop();
    const next = (index + items.length) % items.length;
    setFocused(next);
    updateAngle(-(rtl ? -1 : 1) * next * step);
    links.current[next]?.focus({ preventScroll: true });
    if (layout !== 'ring') links.current[next]?.scrollIntoView({ block: 'nearest', inline: 'center' });
  };
  const finishDrag = () => { const d = drag.current; drag.current = null; if (d?.moved) { suppressClick.current = true; glide(d.velocity); window.setTimeout(() => { suppressClick.current = false; }, 300); } };
  return <>
    <div className="rubrics-layout-options" role="group">
      {(['grid','poster','ring','radial'] as const).map(value => <Button key={value} variant="ghost" size="icon" className="capture-pill" title={value === 'grid' ? menuText(locale, 'grid') : value === 'poster' ? 'Affiches' : premiumText(locale, value)} aria-label={value === 'grid' ? menuText(locale, 'grid') : value === 'poster' ? 'Affiches' : premiumText(locale, value)} aria-pressed={layout === value} onClick={() => chooseLayout(value)} data-testid={`rubrics-layout-${value}`}>{value === 'grid' ? <LayoutGrid className="h-5 w-5" /> : value === 'poster' ? <GalleryHorizontal className="h-5 w-5" /> : value === 'ring' ? <Orbit className="h-5 w-5" /> : <CircleDot className="h-5 w-5" />}</Button>)}
    </div>
    <div ref={stageRef} className={`rubrics-3d-stage ${layout === 'grid' ? 'rubrics-app-stage' : layout === 'radial' ? 'rubrics-radial-stage' : layout === 'poster' ? 'rubrics-poster-stage' : ''}`} data-testid="rubrics-3d-carousel" data-layout={layout} dir={rtl ? 'rtl' : 'ltr'}
      onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home','End'].includes(event.key)) {
          event.preventDefault();
          const grid = stageRef.current?.querySelector('.rubrics-app-grid');
          const columns = layout === 'grid' && grid ? Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').length) : 1;
          focusItem(event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : focused + (event.key === 'ArrowLeft' ? (rtl ? 1 : -1) : event.key === 'ArrowRight' ? (rtl ? -1 : 1) : event.key === 'ArrowUp' ? -columns : columns));
        }
      }}
      onPointerDown={event => {
        if (layout !== 'ring' || event.button !== 0) return;
        stop(); suppressClick.current = false;
        drag.current = { x: event.clientX, y: event.clientY, a: angleRef.current, t: tilt, moved: false, velocity: 0, last: event.clientX, time: performance.now() };
      }}
      onPointerMove={event => {
        const d = drag.current; if (!d) return;
        const dx = event.clientX - d.x, dy = event.clientY - d.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
        if (!d.moved) return;
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
        const now = performance.now();
        d.velocity = Math.max(-600, Math.min(600, (event.clientX - d.last) * .5 / Math.max(.008, (now - d.time) / 1000)));
        d.last = event.clientX; d.time = now;
        updateAngle(d.a + dx * .5);
        setTilt(Math.max(-8, Math.min(8, d.t - dy * .1)));
      }}
      onPointerUp={finishDrag}
      onPointerCancel={() => { if (layout !== 'ring') return; drag.current = null; stop(); suppressClick.current = true; }}
      onPointerLeave={event => { if (!event.currentTarget.hasPointerCapture(event.pointerId)) finishDrag(); }}
      onClickCapture={event => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); suppressClick.current = false; } }}>
      <nav aria-label={layout === 'grid' ? menuText(locale, 'grid') : layout === 'poster' ? 'Affiches' : premiumText(locale, layout)} className={layout === 'grid' ? 'rubrics-app-grid' : layout === 'poster' ? 'rubrics-poster-row' : layout === 'radial' ? 'rubrics-radial-list' : 'rubrics-3d-ring'} style={layout === 'poster' || layout === 'grid' ? undefined : layout === 'ring' ? { transform: `scale(${scale}) translateZ(-${radius}px) rotateX(${tilt}deg) rotateY(${angle}deg)` } : { height: Math.ceil(items.length / 8) * 350, transform: `scale(${Math.min(1, Math.max(.5, stageWidth / 700))})`, transformOrigin: 'top center' }}>
        {items.map((item, i) => {
          const Icon = item.icon;
          const radialAngle = (i % 8 * 45 - 90) * Math.PI / 180;
          const radialRadius = Math.min(132, Math.max(98, stageWidth / 2 - 52));
          const style: CSSProperties = layout === 'poster' || layout === 'grid' ? {} : layout === 'ring' ? { transform: `rotateY(${i * step * (rtl ? -1 : 1)}deg) translateZ(${radius}px)` } : { top: Math.floor(i / 8) * 350 + 170, transform: `translate(-50%, -50%) translate(${Math.cos(radialAngle) * radialRadius * (rtl ? -1 : 1)}px, ${Math.sin(radialAngle) * radialRadius}px)` };
          const props = { ref: (el: HTMLAnchorElement | null) => { links.current[i] = el; }, draggable: false, onClick: onPick, onFocus: () => { setFocused(i); if (!drag.current) { stop(); updateAngle(-i * step * (rtl ? -1 : 1)); } }, 'aria-current': isActive(item.to) ? 'page' as const : undefined, 'aria-label': item.label || ICON_ONLY_RUBRIC_NAMES[item.to], className: `capture-pill ${layout === 'grid' ? 'rubrics-app-card' : layout === 'poster' ? 'rubrics-poster-card' : layout === 'ring' ? 'rubrics-3d-card' : 'rubrics-radial-card'}`, style };
          const content = <><Icon aria-hidden="true" className={layout === 'grid' ? 'rubrics-app-icon' : layout === 'poster' ? 'rubrics-poster-icon shrink-0' : 'h-5 w-5 shrink-0'} />{item.label || layout === 'grid' ? <span className="capture-pill-text">{item.label || ICON_ONLY_RUBRIC_NAMES[item.to]}</span> : null}</>;
          return item.to.endsWith('.html') ? <a key={item.to} href={item.to} {...props}>{content}</a> : <Link key={item.to} to={item.to} {...props}>{content}</Link>;
        })}
      </nav>
    </div>
  </>;
}