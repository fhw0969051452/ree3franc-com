import shopPoster from '@/assets/services/shop-distinct.jpg';
import selectionPoster from '@/assets/services/selection-distinct.jpg';
import newsPoster from '@/assets/services/news-distinct.jpg';
import contactPoster from '@/assets/services/contact-distinct.jpg';
import shopVideo from '@/assets/services/shop-distinct-loop.webm.asset.json';
import selectionVideo from '@/assets/services/selection-distinct-loop.webm.asset.json';
import newsVideo from '@/assets/services/news-distinct-loop.webm.asset.json';
import contactVideo from '@/assets/services/contact-distinct-loop.webm.asset.json';

export const SERVICE_MEDIA = {
  shop: { poster: shopPoster, video: shopVideo.url },
  selection: { poster: selectionPoster, video: selectionVideo.url },
  news: { poster: newsPoster, video: newsVideo.url },
  contact: { poster: contactPoster, video: contactVideo.url },
};