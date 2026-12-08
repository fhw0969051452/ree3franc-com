import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useMediaPreferences } from '@/lib/premiumMediaPrefs';
import { useSiteVideoRef } from '@/lib/siteSound';

type Media = { src: string; kind: 'image' | 'video'; id: string };
type Props = Media & { className?: string; alt?: string; poster?: string; playing?: boolean; muted?: boolean; loop?: boolean; onEnded?: () => void; onNearEnd?: () => void; preloadSrc?: string; onUnavailable?: () => void; onReady?: () => void; focal?: { x: number; y: number }; testId?: string; soundPriority?: number; smoothFade?: boolean };
/** Retain the displayed media until its replacement has decoded successfully. */
export function CrossfadeMedia(props: Props) {
  const prefs = useMediaPreferences();
  const [shown, setShown] = useState<Media | null>(null);
  const [pending, setPending] = useState<Media>(props);
  const [outgoing, setOutgoing] = useState<Media | null>(null);
  const wanted = useRef(props.src);
  wanted.current = props.src;
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    if (props.src !== shown?.src) setPending({ src: props.src, kind: props.kind, id: props.id });
  }, [props.src, props.kind, props.id, shown?.src]);
  useEffect(() => () => { clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (!props.playing || prefs.tranquil || props.src === shown?.src) return;
    // Slow networks and hidden tabs delay decoding: never treat that as a broken file.
    const timeout = setTimeout(() => { if (!document.hidden && navigator.onLine !== false) props.onUnavailable?.(); }, 25000);
    return () => clearTimeout(timeout);
  }, [props.src, shown?.src, props.playing, prefs.tranquil, props.onUnavailable]);
  const ready = (media: Media) => {
    if (wanted.current !== media.src || shown?.src === media.src) return;
    clearTimeout(timer.current);
    setOutgoing(shown);
    setShown(media);
    props.onReady?.();
    timer.current = setTimeout(() => setOutgoing(null), props.smoothFade ? 900 : 550);
  };
  const point = props.focal || prefs.focal[props.id] || { x: 50, y: 50 };
  const renderMedia = (media: Media, state: 'pending' | 'current' | 'outgoing') => {
    const style: CSSProperties = { objectPosition: `${point.x}% ${point.y}%` };
    const common = { className: `${props.className || ''} premium-crossfade-media premium-media-${state}`, style, 'data-testid': state === 'current' ? props.testId : undefined, onError: () => { if (state !== 'outgoing' && wanted.current === media.src) props.onUnavailable?.(); } };
    return media.kind === 'image' ? <img key={media.src} src={media.src} alt={state === 'current' ? props.alt || '' : ''} aria-hidden={state !== 'current'} draggable={false} onLoad={() => ready(media)} {...common} /> :
      <CrossfadeVideo key={media.src} media={media} state={state} playing={props.playing !== false && !prefs.tranquil} muted={props.muted} loop={props.loop} poster={props.poster} onReady={() => ready(media)} onEnded={props.onEnded} onNearEnd={props.onNearEnd} soundPriority={props.muted ? undefined : props.soundPriority} {...common} />;
  };
  return <div className="premium-crossfade-stack" data-transition={props.smoothFade ? 'fade' : prefs.transition} data-smooth-fade={props.smoothFade || undefined} data-has-outgoing={Boolean(outgoing)} data-testid="crossfade-media" data-media-id={shown?.id}>
    {outgoing && renderMedia(outgoing, 'outgoing')}
    {shown && renderMedia(shown, 'current')}
    {pending.src !== shown?.src && renderMedia(pending, 'pending')}
    {props.preloadSrc && props.preloadSrc !== props.src && pending.src === shown?.src && <video key={`preload-${props.preloadSrc}`} src={props.preloadSrc} preload="auto" muted playsInline aria-hidden tabIndex={-1} style={{ display: 'none' }} />}
  </div>;
}
function CrossfadeVideo({ media, state, playing, muted, loop, poster, onReady, onEnded, onNearEnd, soundPriority, ...rest }: {
  media: Media; state: string; playing: boolean; muted?: boolean; loop?: boolean; poster?: string; soundPriority?: number; onReady: () => void; onEnded?: () => void; onNearEnd?: () => void; onError?: () => void; className: string; style: CSSProperties; 'data-testid'?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const soundRef = useSiteVideoRef(soundPriority);
  const setRef = useCallback((el: HTMLVideoElement | null) => { (ref as { current: HTMLVideoElement | null }).current = el; soundRef(el); }, [soundRef]);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const sync = () => {
      if (state !== 'current' || !playing || document.hidden) video.pause();
      else if (!video.ended || loop) void video.play().catch(() => undefined);
    };
    sync();
    video.addEventListener('canplay', sync);
    document.addEventListener('visibilitychange', sync);
    return () => { video.removeEventListener('canplay', sync); document.removeEventListener('visibilitychange', sync); };
  }, [state, playing, loop]);
  const early = useRef(false);
  const nearEnd = useRef(onNearEnd);
  nearEnd.current = onNearEnd;
  useEffect(() => {
    if (state !== 'current' || !playing || loop || !nearEnd.current) return;
    let raf = 0;
    // Lance la bascule 0,6 s avant la fin : le clip suivant, déjà préchargé, fond sur la dernière image sans temps mort.
    const watch = () => {
      const v = ref.current;
      if (v && !early.current && v.duration > 3 && !v.paused && v.duration - v.currentTime <= 0.6) { early.current = true; nearEnd.current?.(); }
      raf = requestAnimationFrame(watch);
    };
    raf = requestAnimationFrame(watch);
    return () => cancelAnimationFrame(raf);
  }, [state, playing, loop]);
  return <video ref={setRef} src={media.src} poster={poster} muted={muted} playsInline preload={state === 'outgoing' ? 'none' : 'auto'} loop={loop} controlsList="nodownload noremoteplayback" disablePictureInPicture onLoadedData={onReady} onEnded={() => { if (state === 'current' && playing && !early.current) onEnded?.(); }} aria-hidden={state !== 'current'} {...rest} />;
}