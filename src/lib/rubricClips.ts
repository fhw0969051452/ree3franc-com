// Animated clips (made free with ffmpeg from the supplied images) shown inside menu rubric buttons.
const files = import.meta.glob("@/assets/rubric-clips/*.asset.json", { eager: true, import: "default" }) as Record<string, { url: string }>;
const clip = (name: string) => Object.entries(files).find(([k]) => k.endsWith(`/${name}.mp4.asset.json`))?.[1]?.url;
export const MENU_BUTTON_CLIP = clip("menu");
const BY_ROUTE: Record<string, string> = {
  "/chaines": "rubric-chaines", "/selection": "rubric-selection", "/nous-ecrire": "rubric-contact",
  "/studio-ia": "rubric-centralc20158", "/magasin": "rubric-magasin", "/repertoire": "rubric-repertoire",
  "/podium": "rubric-classement", "/actus": "rubric-actus", "/monde": "rubric-monde",
  "/cinema": "rubric-cinema", "/": "rubric-central", "/hub-gare": "rubric-gare-central",
};
export const rubricClip = (to: string) => (BY_ROUTE[to] ? clip(BY_ROUTE[to]) : undefined);
