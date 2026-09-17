import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BACKGROUND_VIDEO_EVENT,
  getBackgroundVideoById,
  getStoredBackgroundVideoId,
} from '@/lib/backgroundVideos';

const BACKGROUND_VIDEO_LOOP_DELAY_MS = 20000;

const Leaf = ({ delay, x, duration }) => (
  <motion.div
    initial={{ y: -20, x, rotate: 0, opacity: 0 }}
    animate={{ 
      y: ['0vh', '100vh'], 
      x: [x, x + 50, x - 50, x + 20], 
      rotate: [0, 180, 360],
      opacity: [0, 1, 1, 0]
    }}
    transition={{ duration, repeat: Infinity, delay, ease: "linear" }}
    className="absolute top-0 w-4 h-4 rounded-full bg-gradient-to-br from-green-300 to-emerald-400 blur-[1px] shadow-[0_0_10px_rgba(52,211,153,0.8)]"
    style={{ borderBottomRightRadius: '0px' }}
  />
);

const Particle = ({ color, duration, delay, x, y }) => (
  <motion.div
    initial={{ x, y, scale: 0, opacity: 0 }}
    animate={{ 
      y: [y, y - 100], 
      x: [x, x + (Math.random() * 40 - 20)],
      scale: [0, 1.5, 0],
      opacity: [0, 1, 0]
    }}
    transition={{ duration, repeat: Infinity, delay, ease: "easeInOut" }}
    className={`absolute w-2 h-2 rounded-full blur-[1px] shadow-[0_0_15px_currentColor] ${color} mix-blend-screen`}
  />
);

const Cloud = ({ delay, y, duration, scale }) => (
  <motion.div
    initial={{ x: '-10%', opacity: 0.2 }}
    animate={{ x: '110%', opacity: [0.3, 0.6, 0.3] }}
    transition={{ duration, repeat: Infinity, delay, ease: "linear" }}
    className="absolute bg-white/40 blur-xl rounded-full mix-blend-screen"
    style={{ top: y, width: 300 * scale, height: 100 * scale }}
  />
);

export const PremiumBorders = () => {
  const [hidden, setHidden] = useState(() => document.body.hasAttribute("data-hide-decors"));
  const [customDecors, setCustomDecors] = useState(() => {
    if (document.body.hasAttribute("data-custom-decors")) return true;
    try {
      return localStorage.getItem("lovanet:custom-decors-enabled") === "1";
    } catch {
      return false;
    }
  });

  const backgroundVideoRef = useRef(null);
  const [backgroundVideoId, setBackgroundVideoIdState] = useState(() => getStoredBackgroundVideoId());
  const backgroundVideoUrl = getBackgroundVideoById(backgroundVideoId).url;

  useEffect(() => {
    const sync = () => setBackgroundVideoIdState(getStoredBackgroundVideoId());
    window.addEventListener(BACKGROUND_VIDEO_EVENT, sync);
    return () => window.removeEventListener(BACKGROUND_VIDEO_EVENT, sync);
  }, []);

  // Wait 20 seconds after the video ends before looping it again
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

  useEffect(() => {
    const obs = new MutationObserver(() => {
      setHidden(document.body.hasAttribute("data-hide-decors"));
      setCustomDecors(document.body.hasAttribute("data-custom-decors"));
    });
    obs.observe(document.body, { attributes: true, attributeFilter: ["data-hide-decors", "data-custom-decors"] });
    return () => obs.disconnect();
  }, []);

  const leaves = useMemo(() => Array.from({ length: 20 }).map((_, i) => ({
    id: `leaf-${i}`,
    x: Math.random() * 100,
    delay: Math.random() * 10,
    duration: 10 + Math.random() * 10
  })), []);

  const particles = useMemo(() => Array.from({ length: 30 }).map((_, i) => ({
    id: `part-${i}`,
    x: Math.random() * 100,
    y: Math.random() * 100 + 50,
    delay: Math.random() * 5,
    duration: 3 + Math.random() * 4,
    color: i % 2 === 0 ? 'bg-cyan-300' : 'bg-fuchsia-300'
  })), []);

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
