import oldFirst from "@/assets/selection-banner/selection-01.mp4.asset.json";
import oldFirstPoster from "@/assets/selection-banner/selection-01.jpg.asset.json";
import oldSecond from "@/assets/selection-banner/selection-03.mp4.asset.json";
import oldSecondPoster from "@/assets/selection-banner/selection-03.jpg.asset.json";
import oldThird from "@/assets/selection-banner/selection-04.mp4.asset.json";
import oldThirdPoster from "@/assets/selection-banner/selection-04.jpg.asset.json";

const pointers = import.meta.glob<{ url: string }>("@/assets/services-showcase/*.asset.json", { eager: true, import: "default" });
const at = (name: string) => pointers[`/src/assets/services-showcase/${name}.asset.json`]?.url ?? "";
const clip = (n: number, name: string) => {
  const key = `vitrine-services-${String(n).padStart(2, "0")}`;
  return { id: key, name, src: at(`${key}.mp4`), poster: at(`${key}.jpg`), aspectRatio: n === 1 ? 16 / 9 : 1 };
};

// One owner-supplied clip shown under each service image (same order as SERVICE_LINKS).
export const SERVICE_CARD_CLIPS = [clip(3, "Vitrine lumineuse"), clip(1, "Éclat des services"), clip(7, "Lueur des services"), clip(8, "Signature des services")];

// The two latest owner-supplied clips under the centred Partners & services button.
export const SELECTION_BANNER_MEDIA = [clip(9, "Lien des partenaires"), clip(10, "Relais des partenaires")];

// Former Selection backdrop clips, moved to the Moments page.
export const RETIRED_SELECTION_BACKDROP = [
  (({ src, ...c }) => ({ ...c, url: src }))(clip(5, "Horizon des services")),
  { id: "selection-01", name: "Silhouette de la Sélection", url: oldFirst.url, poster: oldFirstPoster.url },
  { id: "selection-02", name: "Dame en noir de la Sélection", url: oldSecond.url, poster: oldSecondPoster.url },
  { id: "selection-03", name: "Dame en blanc de la Sélection", url: oldThird.url, poster: oldThirdPoster.url },
];
