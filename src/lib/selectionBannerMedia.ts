import oldFirst from "@/assets/selection-banner/selection-01.mp4.asset.json";
import oldFirstPoster from "@/assets/selection-banner/selection-01.jpg.asset.json";
import oldSecond from "@/assets/selection-banner/selection-03.mp4.asset.json";
import oldSecondPoster from "@/assets/selection-banner/selection-03.jpg.asset.json";
import oldThird from "@/assets/selection-banner/selection-04.mp4.asset.json";
import oldThirdPoster from "@/assets/selection-banner/selection-04.jpg.asset.json";

const pointers = import.meta.glob<{ url: string }>("@/assets/services-showcase/*.asset.json", { eager: true, import: "default" });
const at = (name: string) => pointers[`/src/assets/services-showcase/${name}.asset.json`]?.url ?? "";
const NAMES = ["Éclat des services", "Prisme partenaire", "Vitrine lumineuse", "Passage néon", "Horizon des services"];

// Owner-supplied December 8 clips, played whole under the centred Partners & services button.
export const SELECTION_BANNER_MEDIA = NAMES.map((name, i) => {
  const key = `vitrine-services-0${i + 1}`;
  return { id: key, name, src: at(`${key}.mp4`), poster: at(`${key}.jpg`) };
});

// Former Selection backdrop clips, moved to the Moments page.
export const RETIRED_SELECTION_BACKDROP = [
  { id: "selection-01", name: "Silhouette de la Sélection", url: oldFirst.url, poster: oldFirstPoster.url },
  { id: "selection-02", name: "Dame en noir de la Sélection", url: oldSecond.url, poster: oldSecondPoster.url },
  { id: "selection-03", name: "Dame en blanc de la Sélection", url: oldThird.url, poster: oldThirdPoster.url },
];
