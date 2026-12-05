import original from '@/assets/shop-hero-banner.mp4.asset.json';
import clip1 from '@/assets/shop/261205-001.mp4.asset.json';
import poster1 from '@/assets/shop/261205-001.jpg.asset.json';
import clip2 from '@/assets/shop/261205-002.mp4.asset.json';
import poster2 from '@/assets/shop/261205-002.jpg.asset.json';
import dance from '@/assets/shop/261205-004.mp4.asset.json';
import dancePoster from '@/assets/shop/261205-004.jpg.asset.json';

/** Separate from the full-site slideshow; existing footage remains in the shop. */
export const SHOP_BANNER_MEDIA = [
  { id: 'shop-004', src: dance.url, poster: dancePoster.url },
  { id: 'shop-001', src: clip1.url, poster: poster1.url },
  { id: 'shop-002', src: clip2.url, poster: poster2.url },
  { id: 'shop-original', src: original.url, poster: '/multimarket-banner-image-01.svg' },
] as const;