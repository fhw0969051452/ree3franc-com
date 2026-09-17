import React, { useEffect, useRef, useState } from 'react';
import {
  BACKGROUND_VIDEO_EVENT,
  getBackgroundVideoById,
  getStoredBackgroundVideoId,
} from '@/lib/backgroundVideos';

const BACKGROUND_VIDEO_LOOP_DELAY_MS = 20000;

// Arrière-plan : uniquement la vidéo de fond. Les anciens décors animés 3D
// (bandes et blocs fluo) ont été retirés du site.
export const PremiumBorders = () => {
  const backgroundVideoRef = useRef(null);
  const [backgroundVideoId, setBackgroundVideoIdState] = useState(() => getStoredBackgroundVideoId());
  const backgroundVideoUrl = getBackgroundVideoById(backgroundVideoId).url;

  useEffect(() => {
    const sync = () => setBackgroundVideoIdState(getStoredBackgroundVideoId());
    window.addEventListener(BACKGROUND_VIDEO_EVENT, sync);
    return () => window.removeEventListener(BACKGROUND_VIDEO_EVENT, sync);
  }, []);

  // Attendre 20 secondes après la fin de la vidéo avant de la relancer
  useEffect(() => {
    const video = backgroundVideoRef.current;
    if (!video) return;
    let delayTimer = null;
    const handleEnded = () => {
      delayTimer = window.setTimeout(() => {
        video.currentTime = 0;
        video.play().catch(() => {});
      }, BACKGROUND_VIDEO_LOOP_DELAY_MS);
    };
    video.addEventListener('ended', handleEnded);
    return () => {
      video.removeEventListener('ended', handleEnded);
      if (delayTimer !== null) window.clearTimeout(delayTimer);
    };
  }, [backgroundVideoUrl]);

  return (
    <div className="fixed inset-0 pointer-events-none z-[0] overflow-hidden" data-testid="global-video-background">
      <video
        ref={backgroundVideoRef}
        key={backgroundVideoUrl}
        src={backgroundVideoUrl}
        className="absolute inset-0 h-full w-full object-cover opacity-45"
        autoPlay
        muted
        playsInline
        preload="auto"
        data-bg-video
        aria-hidden="true"
      />
    </div>
  );
};
