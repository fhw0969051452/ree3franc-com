import { useEffect, useState } from 'react';
import type { BackgroundVideoOption } from '@/lib/backgroundVideos';

const IMAGE_DISPLAY_MS = 8000;

export function BackgroundImageSlideshow({
  images,
  fallbackUrl,
  paused,
  intervalMs = IMAGE_DISPLAY_MS,
}: {
  images: BackgroundVideoOption[];
  fallbackUrl: string;
  paused: boolean;
  intervalMs?: number;
}) {
  const [index, setIndex] = useState(0);
  const imageKey = images.map(image => `${image.id}:${image.url}`).join('\0');
  const imageCount = images.length;

  useEffect(() => {
    setIndex(0);
  }, [imageKey]);

  useEffect(() => {
    if (paused || imageCount < 2) return undefined;
    const timer = window.setInterval(() => {
      setIndex(current => (current + 1) % imageCount);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [imageKey, imageCount, paused, intervalMs]);

  const image = images[index] ?? images[0];
  return (
    <img
      key={image?.url ?? fallbackUrl}
      src={image?.url ?? fallbackUrl}
      className="absolute inset-0 h-full w-full object-cover object-center"
      alt=""
      aria-hidden="true"
      data-testid="paused-still-background"
    />
  );
}
