import firstVideo from "@/assets/selection-banner/selection-01.mp4.asset.json";
import firstPoster from "@/assets/selection-banner/selection-01.jpg.asset.json";
import secondVideo from "@/assets/selection-banner/selection-03.mp4.asset.json";
import secondPoster from "@/assets/selection-banner/selection-03.jpg.asset.json";
import thirdVideo from "@/assets/selection-banner/selection-04.mp4.asset.json";
import thirdPoster from "@/assets/selection-banner/selection-04.jpg.asset.json";

// Fixed owner-selected sequence: man, woman in black, woman in white.
export const SELECTION_BANNER_MEDIA = [
  { id: "selection-01", subject: "man", src: firstVideo.url, poster: firstPoster.url },
  { id: "selection-02", subject: "woman-black", src: secondVideo.url, poster: secondPoster.url },
  { id: "selection-03", subject: "woman-white", src: thirdVideo.url, poster: thirdPoster.url },
] as const;