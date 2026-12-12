import PosterCoverflow from '@/components/PosterCoverflow';
import { posterFor } from '@/lib/channelMedia';
import type { PublicChannelItem } from '@/components/ChannelWorkspace';
import quad from '@/assets/channels/quad_neon_street.webp.asset.json';
import supercar from '@/assets/channels/red_supercar_street.webp.asset.json';
import hero from '@/assets/channels/bearded_hero.webp.asset.json';
import lady from '@/assets/channels/sword_lady_blue.webp.asset.json';
import monster from '@/assets/channels/crew_monster_truck.webp.asset.json';
import bulldozer from '@/assets/channels/crew_bulldozer.webp.asset.json';

export type ShowcaseImage = { src: string; alt: string; size: 'large' | 'small' };
export const CHANNEL_GALLERY: ShowcaseImage[] = [
  { src: monster.url, alt: 'L’équipe devant le monster truck', size: 'large' },
  { src: hero.url, alt: 'Héros barbu bras croisés', size: 'small' },
  { src: supercar.url, alt: 'Supercar rouge dans la rue néon', size: 'small' },
  { src: lady.url, alt: 'Guerrière à l’épée en robe bleue', size: 'small' },
  { src: quad.url, alt: 'Quad lumineux en ville', size: 'small' },
  { src: bulldozer.url, alt: 'L’équipe devant le bulldozer', size: 'large' },
];

/** Image framed like the Cinéma cards, with a free-scrolling poster carousel underneath. */
export function ChannelShowcase({ image, items, onOpen }: { image: ShowcaseImage; items: PublicChannelItem[]; onOpen: (item: PublicChannelItem) => void }) {
  const cards = items.map(item => ({ ...item, image: posterFor(item.media_url, item.poster_url) ?? '' }));
  return <figure className={`channel-showcase site-glass-card glass3d-panel glass3d-surface min-w-0 overflow-hidden rounded-xl border border-border ${image.size === 'large' ? 'md:col-span-2' : ''}`}>
    <img src={image.src} alt={image.alt} loading="lazy" className="aspect-[5/2] w-full object-cover" />
    {cards.length > 0 && <div className="px-2 pb-2"><PosterCoverflow items={cards} onSelect={item => onOpen(item as PublicChannelItem)} infinite compact /></div>}
  </figure>;
}

export function ChannelGallery({ images, items, onOpen }: { images: ShowcaseImage[]; items: PublicChannelItem[]; onOpen: (item: PublicChannelItem) => void }) {
  return <div className="grid gap-5 md:grid-cols-2" data-testid="channel-gallery">{images.map(image => <ChannelShowcase key={image.src} image={image} items={items} onOpen={onOpen} />)}</div>;
}
