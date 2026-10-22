import { useEffect, useRef, useState } from "react";

// Vidéo décorative muette en boucle : se charge à l'approche de l'écran et
// démarre toujours (même si le système demande moins d'animations, car le
// visiteur a explicitement demandé des vidéos en lecture). Si le navigateur
// bloque la lecture automatique, elle reprend au premier geste du visiteur.
export function DecorativeVideo({ src, fallbackSrc, poster, label, className, testId }: {
  src: string; fallbackSrc?: string; poster: string; label: string; className: string; testId: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [load, setLoad] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute("muted", "");
    let nearby = false;
    const tryPlay = () => {
      if (!nearby || document.hidden) return;
      video.muted = true;
      if (video.paused) void video.play().catch(() => { /* reprise au prochain geste */ });
    };
    const update = () => {
      if (nearby && !document.hidden) { setLoad(true); tryPlay(); }
      else video.pause();
    };
    const observer = new IntersectionObserver(entries => {
      nearby = entries.some(entry => entry.isIntersecting);
      update();
    }, { rootMargin: "600px" });
    observer.observe(video);
    const events = ["loadedmetadata", "loadeddata", "canplay"] as const;
    events.forEach(e => video.addEventListener(e, tryPlay));
    const gesture = () => tryPlay();
    window.addEventListener("pointerdown", gesture, { passive: true });
    window.addEventListener("keydown", gesture);
    window.addEventListener("scroll", gesture, { passive: true });
    document.addEventListener("visibilitychange", update);
    // Filet de sécurité : relance si la lecture s'est arrêtée sans raison.
    const watchdog = window.setInterval(tryPlay, 3000);
    return () => {
      observer.disconnect();
      window.clearInterval(watchdog);
      video.pause();
      events.forEach(e => video.removeEventListener(e, tryPlay));
      window.removeEventListener("pointerdown", gesture);
      window.removeEventListener("keydown", gesture);
      window.removeEventListener("scroll", gesture);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    if (load) videoRef.current?.load();
  }, [load]);

  if (failed) return <img src={poster} alt={label} className={className} data-testid={`${testId}-poster`} />;
  return <video ref={videoRef} poster={poster}
    muted loop playsInline autoPlay preload={load ? "auto" : "none"} aria-label={label} className={className}
    controlsList="nodownload noremoteplayback" disablePictureInPicture disableRemotePlayback
    data-protected-media data-testid={testId}>
    {load && <>
      <source src={src} type="video/webm" onError={fallbackSrc ? undefined : () => setFailed(true)} />
      {fallbackSrc && <source src={fallbackSrc} type="video/mp4" onError={() => setFailed(true)} />}
    </>}
  </video>;
}
