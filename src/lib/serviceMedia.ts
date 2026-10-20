import shopPoster from '@/assets/services/shop-distinct.jpg';
import selectionPoster from '@/assets/services/selection-distinct.jpg';
import newsPoster from '@/assets/services/news-distinct.jpg';
import contactPoster from '@/assets/services/contact-distinct.jpg';

// Boucles animées (parallaxe, lueurs, balayage lumineux, particules) générées depuis les affiches.
export const SERVICE_MEDIA = {
  shop: { poster: shopPoster, video: '/service-videos/shop-animated.mp4' },
  selection: { poster: selectionPoster, video: '/service-videos/selection-animated.mp4' },
  news: { poster: newsPoster, video: '/service-videos/news-animated.mp4' },
  contact: { poster: contactPoster, video: '/service-videos/contact-animated.mp4' },
};