import iceQuad from '@/assets/videos/ice-quad-background.mp4.asset.json';
import iceRace from '@/assets/videos/ice-race-background.mp4.asset.json';
import desertQuad from '@/assets/videos/desert-quad-background.mp4.asset.json';
import futureCity from '@/assets/videos/future-city-background.mp4.asset.json';
import iceQuadPoster from '@/assets/videos/ice-quad-poster.jpeg.asset.json';
import iceRacePoster from '@/assets/videos/ice-race-poster.jpeg.asset.json';
import desertQuadPoster from '@/assets/videos/desert-quad-poster.jpeg.asset.json';
import futureCityPoster from '@/assets/videos/future-city-poster.jpeg.asset.json';
import ferryCity from '@/assets/videos/ferry-city-bg.mp4.asset.json';
import atmosphere from '@/assets/videos/background-atmosphere-v3.mp4.asset.json';
import ferryPoster from '@/assets/ferry-city-still.jpg.asset.json';

export const GENERATED_BACKGROUND_SCENES = [
  { id: 'ice-quad', url: iceQuad.url, poster: iceQuadPoster.url },
  { id: 'ice-race', url: iceRace.url, poster: iceRacePoster.url },
  { id: 'desert-quad', url: desertQuad.url, poster: desertQuadPoster.url },
  { id: 'future-city', url: futureCity.url, poster: futureCityPoster.url },
  { id: 'ferry-city', url: ferryCity.url, poster: ferryPoster.url },
  { id: 'atmosphere', url: atmosphere.url, poster: ferryPoster.url },
] as const;

export const nextBackgroundScene = (index: number) =>
  (index + 1) % GENERATED_BACKGROUND_SCENES.length;