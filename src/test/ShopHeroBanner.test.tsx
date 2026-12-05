import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ShopHeroBanner } from '@/components/ShopHeroBanner';
import { SHOP_BANNER_MEDIA } from '@/lib/shopBannerMedia';

vi.stubGlobal('IntersectionObserver', class {
  observe() {}
  disconnect() {}
});

vi.mock('@/components/CrossfadeMedia', () => ({
  CrossfadeMedia: ({ src, onEnded, muted, testId }: { src: string; onEnded: () => void; muted: boolean; testId: string }) =>
    <video src={src} onEnded={onEnded} muted={muted} data-testid={testId} />,
}));

describe('bannière vidéo du magasin', () => {
  it('adds videos 1 and 2, preserves the previous clip, and excludes video 3', () => {
    expect(SHOP_BANNER_MEDIA).toHaveLength(4);
    expect(SHOP_BANNER_MEDIA[0].src).toContain('261205-004.mp4');
    expect(SHOP_BANNER_MEDIA[1].src).toContain('261205-001.mp4');
    expect(SHOP_BANNER_MEDIA[2].src).toContain('261205-002.mp4');
    expect(SHOP_BANNER_MEDIA[3].src).toContain('shop-hero-banner.mp4');
    expect(SHOP_BANNER_MEDIA.some(clip => clip.src.includes('261205-003.mp4'))).toBe(false);
  });
  it('advances only when the current video ends and loops after the complete playlist', () => {
    render(<ShopHeroBanner />);
    const video = screen.getByTestId('shop-hero-banner-video');
    expect((video as HTMLVideoElement).muted).toBe(true);
    expect(video).toHaveAttribute('src', SHOP_BANNER_MEDIA[0].src);
    fireEvent.timeUpdate(video);
    expect(video).toHaveAttribute('src', SHOP_BANNER_MEDIA[0].src);
    fireEvent.ended(video);
    expect(video).toHaveAttribute('src', SHOP_BANNER_MEDIA[1].src);
    fireEvent.ended(video);
    expect(video).toHaveAttribute('src', SHOP_BANNER_MEDIA[2].src);
    fireEvent.ended(video);
    expect(video).toHaveAttribute('src', SHOP_BANNER_MEDIA[3].src);
    fireEvent.ended(video);
    expect(video).toHaveAttribute('src', SHOP_BANNER_MEDIA[0].src);
  });
});
