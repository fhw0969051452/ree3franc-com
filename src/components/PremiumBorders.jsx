import React, { useEffect, useRef, useState } from 'react';
import { useSlideshowVisibility } from '@/lib/slideshowVisibility';
import { useLocation } from 'react-router-dom';
import {
  BACKGROUND_VIDEO_EVENT,
  getBackgroundVideoSequence,
  getStoredBackgroundVideoId,
  isBackgroundVideoPlaying,
} from '@/lib/backgroundVideos';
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
  const effectivePlaying = playing && !isHubBandwidthRoute && !mediaPreferences.tranquil;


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
      {isBackgroundImage ? (
        <div className="central-slideshow-image soft-interior-frame"
          style={{ opacity: resting || isHubBandwidthRoute ? 0 : 1 }}>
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
          alt=""
          aria-hidden="true"
          data-testid="global-image-background"
        />
        <div className="central-slideshow-glass" aria-hidden="true" />
        </div>
      ) : (
        <video
          ref={backgroundVideoRef}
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
    </div>
  );
};

