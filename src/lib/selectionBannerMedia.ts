import oldFirst from "@/assets/selection-banner/selection-01.mp4.asset.json";
import oldFirstPoster from "@/assets/selection-banner/selection-01.jpg.asset.json";
import oldSecond from "@/assets/selection-banner/selection-03.mp4.asset.json";
import oldSecondPoster from "@/assets/selection-banner/selection-03.jpg.asset.json";
import oldThird from "@/assets/selection-banner/selection-04.mp4.asset.json";
import oldThirdPoster from "@/assets/selection-banner/selection-04.jpg.asset.json";

const pointers = import.meta.glob<{ url: string }>("@/assets/services-showcase/*.asset.json", { eager: true, import: "default" });
const at = (name: string) => pointers[`/src/assets/services-showcase/${name}.asset.json`]?.url ?? "";
const clip = (n: number, name: string) => {
  const key = `vitrine-services-0${n}`;
  return { id: key, name, src: at(`${key}.mp4`), poster: at(`${key}.jpg`) };
};

// One owner-supplied clip shown under each service image (same order as SERVICE_LINKS).
export const SERVICE_CARD_CLIPS = [clip(7, "Lueur des services"), clip(4, "Passage néon"), clip(1, "Éclat des services"), clip(3, "Vitrine lumineuse")];

// Clip under the centred Partners & services button (December 8 replacement).
export const SELECTION_BANNER_MEDIA = [clip(6, "Reflet des partenaires"), clip(2, "Prisme partenaire")];

// Former Selection backdrop clips, moved to the Moments page.
export const RETIRED_SELECTION_BACKDROP = [
  (({ src, ...c }) => ({ ...c, url: src }))(clip(5, "Horizon des services")),
  { id: "selection-01", name: "Silhouette de la Sélection", url: oldFirst.url, poster: oldFirstPoster.url },
  { id: "selection-02", name: "Dame en noir de la Sélection", url: oldSecond.url, poster: oldSecondPoster.url },
  { id: "selection-03", name: "Dame en blanc de la Sélection", url: oldThird.url, poster: oldThirdPoster.url },
];
