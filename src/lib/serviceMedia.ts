import shopPoster from '@/assets/services/shop-distinct.jpg';
import selectionPoster from '@/assets/services/selection-distinct.jpg';
import newsPoster from '@/assets/services/news-distinct.jpg';
import contactPoster from '@/assets/services/contact-distinct.jpg';
import shopLoop from '@/assets/services/service-shop-loop.webm.asset.json';
import shopLoopMp4 from '@/assets/services/service-shop-loop.mp4.asset.json';
import selectionLoop from '@/assets/services/service-selection-loop.webm.asset.json';
import selectionLoopMp4 from '@/assets/services/service-selection-loop.mp4.asset.json';
import newsLoop from '@/assets/services/service-news-loop.webm.asset.json';
import newsLoopMp4 from '@/assets/services/service-news-loop.mp4.asset.json';
import contactLoop from '@/assets/services/service-contact-loop.webm.asset.json';
import contactLoopMp4 from '@/assets/services/service-contact-loop.mp4.asset.json';

// Boucles vidéo importées par le visiteur, associées à chaque rubrique selon
// la couleur dominante (vert = Magasin, rouge = Sélection, jaune = Actus,
// rose = Contact). Lecture automatique en boucle via DecorativeVideo, au
// format WebM lisible par tous les navigateurs.
export const SERVICE_MEDIA = {
  shop: { poster: shopPoster, video: shopLoop.url, fallback: shopLoopMp4.url },
  selection: { poster: selectionPoster, video: selectionLoop.url, fallback: selectionLoopMp4.url },
  news: { poster: newsPoster, video: newsLoop.url, fallback: newsLoopMp4.url },
  contact: { poster: contactPoster, video: contactLoop.url, fallback: contactLoopMp4.url },
};
