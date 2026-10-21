import shopPoster from '@/assets/services/shop-distinct.jpg';
import selectionPoster from '@/assets/services/selection-distinct.jpg';
import newsPoster from '@/assets/services/news-distinct.jpg';
import contactPoster from '@/assets/services/contact-distinct.jpg';
import shopLoop from '@/assets/services/service-shop-loop.mp4.asset.json';
import selectionLoop from '@/assets/services/service-selection-loop.mp4.asset.json';
import newsLoop from '@/assets/services/service-news-loop.mp4.asset.json';
import contactLoop from '@/assets/services/service-contact-loop.mp4.asset.json';

// Boucles vidéo importées par le visiteur, associées à chaque rubrique selon
// la couleur dominante (vert = Magasin, rouge = Sélection, jaune = Actus,
// rose = Contact). Lecture automatique en boucle via DecorativeVideo.
export const SERVICE_MEDIA = {
  shop: { poster: shopPoster, video: shopLoop.url },
  selection: { poster: selectionPoster, video: selectionLoop.url },
  news: { poster: newsPoster, video: newsLoop.url },
  contact: { poster: contactPoster, video: contactLoop.url },
};
