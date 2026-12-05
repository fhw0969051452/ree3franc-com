import { useEffect, useRef, useState } from "react";
import { Film, ImageIcon } from "lucide-react";
import { getVideoThumbnail } from "@/lib/videoThumbnails";

export default function MediaThumbnail({ url, poster, image = false }: { url?: string; poster?: string; image?: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  const [thumbnail, setThumbnail] = useState<string>();
  useEffect(() => {
    setThumbnail(undefined);
    if (poster || image || !url || !container.current) return;
    let visible = false;
    let alive = true;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) void getVideoThumbnail(url, () => alive && visible).then(value => { if (alive && value) setThumbnail(value); });
    });
    observer.observe(container.current);
    return () => { alive = false; observer.disconnect(); };
  }, [url, poster, image]);
  const src = poster || (image ? url : thumbnail);
  return <div ref={container} className="flex h-full w-full items-center justify-center">
    {src ? <img src={src} alt="" loading="lazy" className="h-full w-full object-contain" data-testid="media-thumbnail-image" /> : image ? <ImageIcon className="h-5 w-5 text-muted-foreground" /> : <Film className="h-5 w-5 text-muted-foreground" />}
  </div>;
}