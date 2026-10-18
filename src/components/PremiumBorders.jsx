import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Images, X } from 'lucide-react';
import { SOUND_PRIORITY, useSiteVideoRef } from '@/lib/siteSound';
import { useSlideshowVisibility } from '@/lib/slideshowVisibility';
import { useLocation } from 'react-router-dom';
import {
  BACKGROUND_VIDEO_EVENT,
  DEFAULT_BACKGROUND_VIDEO_ID,
  getBackgroundVideoSequence,
  getPausedStillBackground,
  getStoredBackgroundVideoId,
  isBackgroundVideoPlaying,
} from '@/lib/backgroundVideos';
import {
  FOREGROUND_WIDTH_AUTO_VALUE,
  cancelForegroundAutoHide,
  getForegroundBannerOffset,
  getForegroundResumeIndex,
  hideForegroundBanner,
  keepForegroundBanner,
  scheduleForegroundAutoHide,
  setForegroundBannerLayout,
  setForegroundCursor,
  showForegroundBanner,
  clampForegroundWidth as clampForegroundWidthVw,
  useForegroundBanner,
} from '@/lib/foregroundBanner';
import { isDragDismissEnabled } from '@/lib/footerBannerPrefs';
import { useLocale } from '@/contexts/LocaleContext';
import './BorderBackground.css';
import { useMediaPreferences, getMediaPreferences } from '@/lib/premiumMediaPrefs';
import animatedBackdrop from '@/assets/videos/ferry-city-bg.mp4.asset.json';
import animatedBackdropWebm from '@/assets/videos/ferry-city-bg.webm.asset.json';

const BACKGROUND_VIDEO_LOOP_DELAY_MS = 20000;
const BACKGROUND_IMAGE_DISPLAY_MS = 8000;

// Même système que la bannière vidéo flottante : chaque bord et chaque angle se saisit.
const RESIZE_DIRS = ['n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se'];
const HANDLE_CLASS = {
  n: '-top-1.5 inset-x-8 h-3 cursor-ns-resize',
  s: '-bottom-1.5 inset-x-8 h-3 cursor-ns-resize',
  w: '-left-1.5 inset-y-8 w-3 cursor-ew-resize',
  e: '-right-1.5 inset-y-8 w-3 cursor-ew-resize',
  nw: '-left-1.5 -top-1.5 h-6 w-6 cursor-nwse-resize',
  ne: '-right-1.5 -top-1.5 h-6 w-6 cursor-nesw-resize',
  sw: '-left-1.5 -bottom-1.5 h-6 w-6 cursor-nesw-resize',
  se: '-right-1.5 -bottom-1.5 h-6 w-6 cursor-nwse-resize',
};
// Course vers le bas (fraction de la hauteur) avant que le relâchement retire la bannière.
const DRAG_DISMISS_RATIO = 0.45;
const DRAG_DISMISS_ARM = 0.5;
const clampRange = (value, a, b) => Math.min(Math.max(value, Math.min(a, b)), Math.max(a, b));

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
  const { hidden: bannerHiddenState, width: savedWidth, offset: bannerOffset } = useForegroundBanner();
  const bannerHidden = isBanner && bannerHiddenState;
  // En pause : l'image encadrée d'avant-plan est masquée, une image fixe remplit le fond noir.
  const stillBackdrop = isBanner;
  const animatedBackdropRef = useRef(null);
  useEffect(() => {
    const video = animatedBackdropRef.current;
    if (!video) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      if (!isHubBandwidthRoute && !mediaPreferences.tranquil && !document.hidden) {
        video.play().catch(() => {});
      } else video.pause();
    };
    update();
    document.addEventListener('visibilitychange', update);
    reduced.addEventListener('change', update);
    return () => {
      video.pause();
      document.removeEventListener('visibilitychange', update);
      reduced.removeEventListener('change', update);
    };
  }, [playing, isHubBandwidthRoute, mediaPreferences.tranquil, stillBackdrop]);
  const isHome = /^\/(?:[a-z]{2})?\/?$/.test(pathname || '/');
  const fr = locale === 'fr';
  const frameRef = useRef(null);
  const frameWidth = savedWidth;
  const effectivePlaying = playing && !isHubBandwidthRoute && !mediaPreferences.tranquil && !bannerHidden;
  const [rect, setRect] = useState(null);
  const [dismissProgress, setDismissProgress] = useState(0);
  const dragRef = useRef(null);

  // Masquage automatique 10 s après l'arrivée sur l'accueil, une seule fois par visite.
  // En pause par défaut, l'image du fond reste affichée : rien ne disparaît ni ne bouge.
  useEffect(() => {
    if (!isBanner || !isHome || bannerHiddenState || !playing) return undefined;
    scheduleForegroundAutoHide();
    return cancelForegroundAutoHide;
  }, [isBanner, isHome, bannerHiddenState, playing]);

  // Au retour de la bannière, elle reprend après la vidéo que le ruban lisait déjà.
  const wasHidden = useRef(bannerHidden);
  useEffect(() => {
    if (wasHidden.current && !bannerHidden) {
      setSequenceIndex(getForegroundResumeIndex() % Math.max(1, backgroundVideoSequence.length));
    }
    wasHidden.current = bannerHidden;
  }, [bannerHidden]);

  // Le ruban d'arrière-plan reprend la séquence après la vidéo affichée ici.
  useEffect(() => {
    if (isBanner && !bannerHiddenState) setForegroundCursor(sequenceIndex);
  }, [sequenceIndex, isBanner, bannerHiddenState]);

  const frameStyle = {
    opacity: resting || isHubBandwidthRoute ? 0 : 1 - dismissProgress * 0.6,
    transform: `translate(calc(-50% + ${bannerOffset.x}px), calc(-50% + ${bannerOffset.y}px))`,
    ...(frameWidth ? { width: `${frameWidth}vw`, maxWidth: `${frameWidth}vw` } : null),
  };

  // Le calque de contrôles suit le cadre, qui change de taille avec chaque image.
  const measure = useCallback(() => {
    const el = frameRef.current;
    if (!el) { setRect(null); return; }
    const r = el.getBoundingClientRect();
    setRect((prev) => (prev && Math.abs(prev.left - r.left) < 0.5 && Math.abs(prev.top - r.top) < 0.5 && Math.abs(prev.width - r.width) < 0.5 && Math.abs(prev.height - r.height) < 0.5
      ? prev : { left: r.left, top: r.top, width: r.width, height: r.height }));
  }, []);
  useEffect(() => {
    measure();
    const el = frameRef.current;
    const observer = typeof ResizeObserver !== 'undefined' && el ? new ResizeObserver(measure) : null;
    if (observer && el) observer.observe(el);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, [measure, bannerHidden, isBanner, isBackgroundImage, backgroundVideoUrl, frameWidth, bannerOffset.x, bannerOffset.y]);

  const trackPointer = (session) => {
    dragRef.current = session;
    const move = (event) => session.move(event);
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      dragRef.current = null;
      session.finish();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  };

  // Déplacer : on saisit la barre du haut ; tirée vers le bas depuis le bord, la bannière se retire.
  const startMove = (event) => {
    if (!rect || (event.button !== undefined && event.button !== 0)) return;
    event.preventDefault();
    keepForegroundBanner();
    const startX = event.clientX;
    const startY = event.clientY;
    const start = getForegroundBannerOffset();
    const box = rect;
    const xRange = [8 - box.left, window.innerWidth - 8 - (box.left + box.width)];
    const yRange = [8 - box.top, window.innerHeight - 8 - (box.top + box.height)];
    const atBottom = box.top + box.height >= window.innerHeight - 8 - 56;
    let last = start;
    let progress = 0;
    trackPointer({
      move: (e) => {
        const dx = clampRange(e.clientX - startX, xRange[0], xRange[1]);
        const rawDy = e.clientY - startY;
        let dy = clampRange(rawDy, yRange[0], yRange[1]);
        progress = 0;
        if (isDragDismissEnabled() && atBottom && rawDy > 0) {
          progress = Math.min(1, rawDy / Math.max(64, box.height * DRAG_DISMISS_RATIO));
          dy = Math.max(yRange[0], yRange[1]);
        }
        setDismissProgress(progress);
        last = { x: start.x + dx, y: start.y + dy };
        setForegroundBannerLayout({ offset: last }, false);
      },
      finish: () => {
        setDismissProgress(0);
        setForegroundBannerLayout({ offset: last }, true);
        if (progress >= DRAG_DISMISS_ARM) hideForegroundBanner();
      },
    });
  };

  // Redimensionner : le rapport de la bannière est conservé, le bord opposé reste en place.
  const startResize = (dir) => (event) => {
    if (!rect) return;
    event.preventDefault();
    event.stopPropagation();
    keepForegroundBanner();
    const startX = event.clientX;
    const startY = event.clientY;
    const start = getForegroundBannerOffset();
    const box = rect;
    const ratio = box.width / Math.max(1, box.height);
    let lastWidth = (box.width / window.innerWidth) * 100;
    let lastOffset = start;
    // La hauteur d\u00e9pend du m\u00e9dia : on mesure le cadre et on rattrape l'\u00e9cart pour garder le bord oppos\u00e9 en place.
    const settle = () => {
      const el = frameRef.current;
      if (!el) return;
      const b = el.getBoundingClientRect();
      const fixX = dir.includes('e') ? box.left - b.left : dir.includes('w') ? box.left + box.width - (b.left + b.width) : 0;
      const fixY = dir.includes('s') ? box.top - b.top : dir.includes('n') ? box.top + box.height - (b.top + b.height) : 0;
      if (Math.abs(fixX) < 0.5 && Math.abs(fixY) < 0.5) return;
      lastOffset = { x: lastOffset.x + fixX, y: lastOffset.y + fixY };
      setForegroundBannerLayout({ width: lastWidth, offset: lastOffset }, false);
    };
    trackPointer({
      move: (e) => {
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        const horizontal = dir.includes('e') ? dx : dir.includes('w') ? -dx : null;
        const vertical = dir.includes('s') ? dy * ratio : dir.includes('n') ? -dy * ratio : null;
        const grow = horizontal !== null && vertical !== null
          ? (Math.abs(horizontal) >= Math.abs(vertical) ? horizontal : vertical)
          : (horizontal ?? vertical ?? 0);
        lastWidth = clampForegroundWidthVw(((box.width + grow) / window.innerWidth) * 100);
        const appliedGrow = (lastWidth / 100) * window.innerWidth - box.width;
        lastOffset = {
          x: start.x + (dir.includes('e') ? appliedGrow / 2 : dir.includes('w') ? -appliedGrow / 2 : 0),
          y: lastOffset.y,
        };
        setForegroundBannerLayout({ width: lastWidth, offset: lastOffset }, false);
        window.requestAnimationFrame(settle);
      },
      finish: () => {
        settle();
        setForegroundBannerLayout({ width: lastWidth, offset: lastOffset }, true);
      },
    });
  };
  const crossInside = rect ? rect.left + rect.width + 44 + 8 > window.innerWidth : false;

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
      // En pause, rien ne défile : une vidéo illisible reste à l'écran.
      if (!effectivePlaying) return;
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
  }, [backgroundVideoUrl, backgroundVideoSequence.length, pathname, effectivePlaying]);

  useEffect(() => {
    setResting(false);
  }, [backgroundVideoUrl]);

  useEffect(() => {
    setSequenceIndex(0);
  }, [backgroundVideoId, locale]);

  return (
    <div className="fixed inset-0 pointer-events-none z-[0] overflow-hidden" data-testid="global-video-background" data-hidden={centerHidden ? "true" : "false"} style={{ visibility: centerHidden ? "hidden" : "visible" }}>
      {stillBackdrop ? (
        <><img
          src={getPausedStillBackground().url}
          className="absolute inset-0 h-full w-full object-cover object-center"
          alt=""
          aria-hidden="true"
          data-testid="paused-still-background"
        />
        <video ref={animatedBackdropRef} autoPlay
          poster={getPausedStillBackground().url} muted loop playsInline
          preload="auto"
          className="absolute inset-0 h-full w-full object-cover object-center"
          controlsList="nodownload noremoteplayback" disablePictureInPicture disableRemotePlayback
          data-protected-media data-testid="animated-full-background"
          onLoadedData={() => {
            if (!isHubBandwidthRoute && !mediaPreferences.tranquil && !document.hidden) {
              animatedBackdropRef.current?.play().catch(() => {});
            }
          }}>
          <source src={animatedBackdropWebm.url} type="video/webm" />
          <source src={animatedBackdrop.url} type="video/mp4" />
        </video>
        </>
      ) : bannerHidden ? null : isBackgroundImage ? (
        <div ref={frameRef} className="central-slideshow-image soft-interior-frame"
          style={frameStyle}>
        <img
          key={backgroundVideoUrl}
          src={backgroundVideoUrl}
          onLoad={(event) => {
            const image = event.currentTarget;
            if (effectivePlaying && image.naturalWidth === image.naturalHeight && image.naturalWidth > 0 && backgroundVideoSequence.length > 1) {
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
      {isBanner && !stillBackdrop && !bannerHidden && !centerHidden && rect && typeof document !== 'undefined' && createPortal(
        <div
          className="pointer-events-none fixed z-[100]"
          style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
          data-testid="foreground-banner-overlay"
        >
          {RESIZE_DIRS.map((dir) => (
            <div
              key={dir}
              className={`pointer-events-auto absolute z-[4] ${HANDLE_CLASS[dir]}`}
              style={{ touchAction: 'none' }}
              onPointerDown={startResize(dir)}
              data-resize-handle={dir}
              data-testid={`foreground-banner-resize-${dir}`}
              aria-hidden="true"
            />
          ))}
          <div
            className="pointer-events-auto absolute inset-x-0 top-0 z-[3] h-8 cursor-grab active:cursor-grabbing"
            style={{ touchAction: 'none' }}
            onPointerDown={startMove}
            title={fr ? 'D\u00e9placer la banni\u00e8re' : 'Move banner'}
            data-testid="foreground-banner-grab"
          >
            <div className="pointer-events-none absolute left-1/2 top-1 z-[5] h-1.5 w-24 -translate-x-1/2 rounded-full bg-white/45" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={hideForegroundBanner}
            className={`pointer-events-auto absolute z-[6] flex h-9 w-9 items-center justify-center rounded-full border border-white/60 bg-white/25 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white/40 ${crossInside ? 'right-2 bottom-2' : '-right-11 bottom-0'}`}
            aria-label={fr ? 'Fermer la banni\u00e8re' : 'Close banner'}
            title={fr ? 'Fermer la banni\u00e8re' : 'Close banner'}
            data-testid="foreground-banner-close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>,
        document.body,
      )}
      {bannerHidden && !stillBackdrop && typeof document !== 'undefined' && createPortal(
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

