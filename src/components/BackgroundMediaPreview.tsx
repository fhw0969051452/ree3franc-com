import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import MediaThumbnail from "./MediaThumbnail";

export default function BackgroundMediaPreview({ url, poster, image = false }: { url: string; poster?: string; image?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => { if (!visible) setPlaying(false); }, [visible]);
  if (image && !url) return <div className="aspect-video w-full bg-gradient-to-br from-background via-muted to-background" aria-hidden="true" />;
  if (image) return <img src={url} alt="" loading="lazy" className="aspect-video w-full object-cover" />;
  return <div ref={container} className="relative aspect-video w-full overflow-hidden bg-muted">
    {playing && visible ? <video src={url} poster={poster || undefined} muted autoPlay playsInline controls onEnded={() => setPlaying(false)} className="h-full w-full object-contain" /> : <>
      <MediaThumbnail url={url} poster={poster} />
      <Button variant="ghost" size="icon" aria-label="Lire l’aperçu" title="Lire l’aperçu" className="absolute bottom-1 right-1 h-7 w-7" onClick={() => setPlaying(true)}><Play className="h-3 w-3" /></Button>
    </>}
  </div>;
}