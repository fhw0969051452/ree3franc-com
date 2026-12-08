// Animated clips (made free with ffmpeg from the supplied images) shown inside menu rubric buttons.
const files = import.meta.glob("@/assets/rubric-clips/*.asset.json", { eager: true, import: "default" }) as Record<string, { url: string }>;
const clip = (name: string) => Object.entries(files).find(([k]) => k.endsWith(`/${name}.mp4.asset.json`))?.[1]?.url;
export const MENU_BUTTON_CLIP: string | undefined = undefined;
// Only the Actus rubric button plays the supplied video 1.
const BY_ROUTE: Record<string, string> = { "/actus": "menu" };
export const rubricClip = (to: string) => (BY_ROUTE[to] ? clip(BY_ROUTE[to]) : undefined);
