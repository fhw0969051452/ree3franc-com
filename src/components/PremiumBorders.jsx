import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Images, Minus, Plus, X } from 'lucide-react';
import { SOUND_PRIORITY, useSiteVideoRef } from '@/lib/siteSound';
import { useSlideshowVisibility } from '@/lib/slideshowVisibility';
import { useLocation } from 'react-router-dom';
import {
  BACKGROUND_VIDEO_EVENT,
  DEFAULT_BACKGROUND_VIDEO_ID,
  getBackgroundVideoSequence,
  getStoredBackgroundVideoId,
  isBackgroundVideoPlaying,
} from '@/lib/backgroundVideos';
import {
  FOREGROUND_WIDTH_AUTO_VALUE,
  FOREGROUND_WIDTH_STEP,
  cancelForegroundAutoHide,
  clampForegroundWidth,
  getForegroundCursor,
  hideForegroundBanner,
  scheduleForegroundAutoHide,
  setForegroundBannerWidth,
  setForegroundCursor,
  showForegroundBanner,
  useForegroundBanner,
} from '@/lib/foregroundBanner';
import { useLocale } from '@/contexts/LocaleContext';
import './BorderBackground.css';
import { useMediaPreferences, getMediaPreferences } from '@/lib/premiumMediaPrefs';

const BACKGROUND_VIDEO_LOOP_DELAY_MS = 20000;
const BACKGROUND_IMAGE_DISPLAY_MS = 8000;

// Arrière-plan : uniquement la vidéo de fond, choisie (et mise en pause) par page.
export const PremiumBorders = () => {
  const mediaPreferences = useMediaPreferences();
  const { center: centerHidden } = useSlideshowVisibility();
  const backgroundVideoRef = useRef(null);
  const soundRef = useSiteVideoRef(SOUND_PRIORITY.foregroundBanner, (el) => { backgroundVideoRef.current = el; });
  const { locale } = useLocale();
  const location = useLocation();
  const pathname = location?.pathname;
  // Le Hub 3D du Magasin est GPU-intensif : mettre le fond en pause sur cette
  // route lib\u00e8re la bande passante de d\u00e9codage/rendu pour le Hub.
  const isHubBandwidthRoute = Boolean(pathname && pathname.startsWith('/magasin'));
  const [backgroundVideoId, setBackgroundVideoIdState] = useState(() => getStoredBackgroundVideoId(pathname));
  const [sequenceIndex, setSequenceIndex] = useState(0);
  const [playing, setPlaying] = useState(() => isBackgroundVideoPlaying(pathname));
  const [resting, setResting] = useState(false);
  const backgroundVideoSequence = getBackgroundVideoSequence(backgroundVideoId, locale);
  const activeBackgroundVideo = backgroundVideoSequence[sequenceIndex] ?? backgroundVideoSequence[0];
  const backgroundVideoUrl = activeBackgroundVideo.url;
  const isBackgroundImage = activeBackgroundVideo.mediaType === 'image';
  // Bannière encadrée : seulement pour le diaporama par défaut, pas pour un fond choisi à la main.
  const isBanner = backgroundVideoId === DEFAULT_BACKGROUND_VIDEO_ID;
  const { hidden: bannerHiddenState, width: savedWidth } = useForegroundBanner();
  const bannerHidden = isBanner && bannerHiddenState;
  const isHome = /^\/(?:[a-z]{2})?\/?$/.test(pathname || '/');
  const fr = locale === 'fr';
  const frameRef = useRef(null);
  const [dragWidth, setDragWidth] = useState(null);
  const frameWidth = dragWidth ?? savedWidth;
  const effectivePlaying = playing && !isHubBandwidthRoute && !mediaPreferences.tranquil && !bannerHidden;

  // Masquage automatique 10 s après l'arrivée sur l'accueil, une seule fois par visite.
  useEffect(() => {
    if (!isBanner || !isHome || bannerHiddenState) return undefined;
    scheduleForegroundAutoHide();
    return cancelForegroundAutoHide;
  }, [isBanner, isHome, bannerHiddenState]);

  // Au retour de la bannière, reprendre là où le ruban d'arrière-plan s'est arrêté.
  const wasHidden = useRef(bannerHidden);
  useEffect(() => {
    if (wasHidden.current && !bannerHidden) {
      setSequenceIndex(getForegroundCursor() % Math.max(1, backgroundVideoSequence.length));
    }
    wasHidden.current = bannerHidden;
  }, [bannerHidden]);

  // Le ruban d'arrière-plan lit la même séquence à partir de cette position.
  useEffect(() => {
    if (isBanner && !bannerHiddenState) setForegroundCursor(sequenceIndex);
  }, [sequenceIndex, isBanner, bannerHiddenState]);

  const frameStyle = {
    opacity: resting || isHubBandwidthRoute ? 0 : 1,
    ...(frameWidth ? { width: `${frameWidth}vw`, maxWidth: `${frameWidth}vw` } : null),
  };
  const currentWidth = savedWidth ?? FOREGROUND_WIDTH_AUTO_VALUE;
  const resizeBy = (delta) => setForegroundBannerWidth(currentWidth + delta);
  const startResize = (event) => {
    const frame = frameRef.current;
    if (!frame) return;
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget;
    const startX = event.clientX;
    const viewport = window.innerWidth;
    const startWidth = (frame.getBoundingClientRect().width / viewport) * 100;
    let last = clampForegroundWidth(startWidth);
    handle.setPointerCapture?.(event.pointerId);
    const move = (moveEvent) => {
      last = clampForegroundWidth(startWidth + (((moveEvent.clientX - startX) * 2) / viewport) * 100);
      setDragWidth(last);
    };
    const stop = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', stop);
      handle.removeEventListener('pointercancel', stop);
      setDragWidth(null);
      setForegroundBannerWidth(last);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', stop);
    handle.addEventListener('pointercancel', stop);
  };
  const bannerControls = isBanner && (
    <>
      <div className="central-banner-controls" data-testid="foreground-banner-controls">
        <button type="button" onClick={() => resizeBy(-FOREGROUND_WIDTH_STEP)} aria-label={fr ? 'Réduire la bannière' : 'Shrink banner'} title={fr ? 'Réduire la bannière' : 'Shrink banner'} data-testid="foreground-banner-smaller"><Minus className="h-4 w-4" /></button>
        <button type="button" onClick={() => resizeBy(FOREGROUND_WIDTH_STEP)} aria-label={fr ? 'Agrandir la bannière' : 'Enlarge banner'} title={fr ? 'Agrandir la bannière' : 'Enlarge banner'} data-testid="foreground-banner-larger"><Plus className="h-4 w-4" /></button>
        <button type="button" onClick={hideForegroundBanner} aria-label={fr ? 'Fermer la bannière' : 'Close banner'} title={fr ? 'Fermer la bannière' : 'Close banner'} data-testid="foreground-banner-close"><X className="h-4 w-4" /></button>
      </div>
      <span className="central-banner-handle" onPointerDown={startResize} title={fr ? 'Redimensionner' : 'Resize'} data-testid="foreground-banner-handle" />
    </>
  );


  useEffect(() => {
    const sync = () => {
      setBackgroundVideoIdState(getStoredBackgroundVideoId(pathname));
      setSequenceIndex(0);
      setPlaying(isBackgroundVideoPlaying(pathname));
    };
    sync();
    window.addEventListener(BACKGROUND_VIDEO_EVENT, sync);
    return () => window.removeEventListener(BACKGROUND_VIDEO_EVENT, sync);
  }, [pathname]);

  // Appliquer lecture / pause + anti-freeze : si la vidéo s'arrête sur une image
  // avant sa vraie fin (micro-coupure réseau, pause navigateur), on la relance.
  useEffect(() => {
    const video = backgroundVideoRef.current;
    if (!video) return;
    if (isBackgroundImage) {
      video.pause();
      return;
    }
    if (effectivePlaying) video.play().catch(() => {});
    else video.pause();

    const resumeIfStuck = () => {
      if (getMediaPreferences().tranquil || document.hidden) return;
      if (isHubBandwidthRoute) return;
      if (!isBackgroundVideoPlaying(pathname)) return;
      if (video.ended) return; // la vraie fin est gérée par le délai de boucle
      video.play().catch(() => {});
    };
    video.addEventListener('pause', resumeIfStuck);
    video.addEventListener('stalled', resumeIfStuck);
    video.addEventListener('suspend', resumeIfStuck);
    const watchdog = window.setInterval(() => {
      if (getMediaPreferences().tranquil || document.hidden) return;
      if (isHubBandwidthRoute) return;
      if (!isBackgroundVideoPlaying(pathname)) return;
      if (video.paused && !video.ended) video.play().catch(() => {});
    }, 3000);
    return () => {
      video.removeEventListener('pause', resumeIfStuck);
      video.removeEventListener('stalled', resumeIfStuck);
      video.removeEventListener('suspend', resumeIfStuck);
      window.clearInterval(watchdog);
    };
  }, [effectivePlaying, backgroundVideoUrl, pathname, isHubBandwidthRoute, isBackgroundImage]);

  useEffect(() => {
    if (!isBackgroundImage || !effectivePlaying || backgroundVideoSequence.length <= 1) return;
    const timer = window.setTimeout(() => {
      setSequenceIndex((current) => (current + 1) % backgroundVideoSequence.length);
    }, BACKGROUND_IMAGE_DISPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [isBackgroundImage, effectivePlaying, backgroundVideoSequence.length, backgroundVideoUrl]);

  // Attendre 20 secondes après la fin de la vidéo avant de la relancer,
  // sans laisser la dernière image figée à l'écran pendant l'attente.
  useEffect(() => {
    const video = backgroundVideoRef.current;
    if (!video) return;
    let delayTimer = null;
    const handleEnded = () => {
      if ((activeBackgroundVideo.id.startsWith('bg-import-') || activeBackgroundVideo.id.startsWith('bg-mix-')) && backgroundVideoSequence.length > 1) {
        setSequenceIndex((current) => (current + 1) % backgroundVideoSequence.length);
        return;
      }
      setResting(true);
      delayTimer = window.setTimeout(() => {
        if (backgroundVideoSequence.length > 1) {
          setSequenceIndex((current) => (current + 1) % backgroundVideoSequence.length);
          return;
        }
        video.currentTime = 0;
        setResting(false);
        if (!getMediaPreferences().tranquil && isBackgroundVideoPlaying(pathname)) video.play().catch(() => {});
      }, BACKGROUND_VIDEO_LOOP_DELAY_MS);
    };
    // Une vidéo illisible ne doit pas bloquer la séquence.
    const handleError = () => {
      if (backgroundVideoSequence.length > 1) setSequenceIndex((current) => (current + 1) % backgroundVideoSequence.length);
    };
    video.addEventListener('ended', handleEnded);
    video.addEventListener('error', handleError);
    return () => {
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('error', handleError);
      if (delayTimer !== null) window.clearTimeout(delayTimer);
      setResting(false);
    };
  }, [backgroundVideoUrl, backgroundVideoSequence.length, pathname]);

  useEffect(() => {
    setResting(false);
  }, [backgroundVideoUrl]);

  useEffect(() => {
    setSequenceIndex(0);
  }, [backgroundVideoId, locale]);

  return (
    <div className="fixed inset-0 pointer-events-none z-[0] overflow-hidden" data-testid="global-video-background" data-hidden={centerHidden ? "true" : "false"} style={{ visibility: centerHidden ? "hidden" : "visible" }}>
      {bannerHidden ? null : isBackgroundImage ? (
        <div ref={frameRef} className="central-slideshow-image soft-interior-frame"
          style={frameStyle}>
        <img
          key={backgroundVideoUrl}
          src={backgroundVideoUrl}
          onLoad={(event) => {
            const image = event.currentTarget;
            if (image.naturalWidth === image.naturalHeight && image.naturalWidth > 0 && backgroundVideoSequence.length > 1) {
              setSequenceIndex((current) => (current + 1) % backgroundVideoSequence.length);
            }
          }}
          className="central-slideshow-media object-contain object-center transition-opacity duration-700"
          style={frameWidth ? { width: '100%', maxWidth: 'none' } : undefined}
          alt=""
          aria-hidden="true"
          data-testid="global-image-background"
        />
        <div className="central-slideshow-glass" aria-hidden="true" />
        {bannerControls}
        </div>
      ) : isBanner ? (
        <div ref={frameRef} className="central-slideshow-image soft-interior-frame"
          style={{ ...frameStyle, width: `${frameWidth ?? FOREGROUND_WIDTH_AUTO_VALUE}vw`, maxWidth: `${frameWidth ?? FOREGROUND_WIDTH_AUTO_VALUE}vw` }}>
        <video
          ref={soundRef}
          key={backgroundVideoUrl}
          src={backgroundVideoUrl}
          className="central-slideshow-media"
          style={{ width: '100%', maxWidth: 'none', aspectRatio: '16 / 9', objectFit: 'contain', background: '#000' }}
          autoPlay={effectivePlaying}
          muted
          playsInline
          preload="auto"
          data-bg-video
          data-bg-resting={resting ? 'true' : 'false'}
          aria-hidden="true"
        />
        <div className="central-slideshow-glass" aria-hidden="true" />
        {bannerControls}
        </div>
      ) : (
        <video
          ref={soundRef}
          key={backgroundVideoUrl}
          src={backgroundVideoUrl}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-700"
          style={{ opacity: resting || isHubBandwidthRoute ? 0 : 1 }}
          autoPlay={effectivePlaying}
          muted
          playsInline
          preload={isHubBandwidthRoute ? 'none' : 'auto'}
          data-bg-video
          data-bg-resting={resting ? 'true' : 'false'}
          aria-hidden="true"
        />
      )}
      {bannerHidden && typeof document !== 'undefined' && createPortal(
        <button
          type="button"
          onClick={showForegroundBanner}
          className="glass3d-panel fixed bottom-4 right-[7.5rem] z-[100] flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white shadow-xl"
          aria-label={fr ? 'Afficher la bannière' : 'Show banner'}
          title={fr ? 'Afficher la bannière' : 'Show banner'}
          data-testid="foreground-banner-restore"
        >
          <Images className="h-4 w-4" />
        </button>,
        document.body,
      )}
    </div>
  );
};

