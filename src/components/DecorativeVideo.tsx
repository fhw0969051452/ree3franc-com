import { useEffect, useRef, useState } from "react";

export function DecorativeVideo({ src, fallbackSrc, poster, label, className, testId }: {
  src: string; fallbackSrc?: string; poster: string; label: string; className: string; testId: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [load, setLoad] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let nearby = false;
    const update = () => {
      if (nearby && !document.hidden && !motion.matches) {
        setLoad(true);
        void video.play().catch(() => { /* Retain the original poster. */ });
      } else video.pause();
    };
    const observer = new IntersectionObserver(entries => {
      nearby = entries.some(entry => entry.isIntersecting);
      update();
    }, { rootMargin: "600px" });
    observer.observe(video);
    video.addEventListener("loadeddata", update);
    video.addEventListener("canplay", update);
    document.addEventListener("visibilitychange", update);
    motion.addEventListener("change", update);
    return () => {
      observer.disconnect();
      video.pause();
      video.removeEventListener("loadeddata", update);
      video.removeEventListener("canplay", update);
      document.removeEventListener("visibilitychange", update);
      motion.removeEventListener("change", update);
    };
  }, []);
  useEffect(() => {
    if (load && fallbackSrc) videoRef.current?.load();
  }, [load, fallbackSrc]);
  if (failed) return <img src={poster} alt={label} className={className} data-testid={`${testId}-poster`} />;
  const onSourceError = fallbackSrc ? undefined : () => setFailed(true);
  return <video ref={videoRef} src={load && !fallbackSrc ? src : undefined} poster={poster}
    muted loop playsInline autoPlay={load} preload={load ? "auto" : "none"} aria-label={label} className={className}
    controlsList="nodownload noremoteplayback" disablePictureInPicture disableRemotePlayback
    data-protected-media data-testid={testId} onError={onSourceError}>
    {load && fallbackSrc && <>
      <source src={src} type="video/webm" />
      <source src={fallbackSrc} type="video/mp4" onError={() => setFailed(true)} />
    </>}
  </video>;
}