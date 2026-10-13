// Vidéos importées (renommées v001, v002…), dédoublonnées par poids à l'import,
// réparties en alternance sur trois sections : aucune vidéo n'apparaît dans deux sections.
type Pointer = { url: string };
const modules = import.meta.glob<Pointer>("@/assets/mix/*.mp4.asset.json", { eager: true, import: "default" });
const all = Object.entries(modules)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, asset]) => ({ label: path.split("/").pop()!.replace(".mp4.asset.json", ""), url: asset.url }))
  .filter((item, i, list) => list.findIndex(other => other.url === item.url) === i);

const pick = (slot: number) => all.filter((_, i) => i % 3 === slot);
/** Arrière-plan défilant (ruban de bordure). */
export const MIX_BACKGROUND = pick(0).map(v => ({ id: `mix-bg-${v.label}`, url: v.url, label: v.label, mediaType: "video" as const }));
/** Avant-plan défilant (diaporama central). */
export const MIX_FOREGROUND = pick(1).map(v => ({ id: `bg-mix-${v.label}`, label: v.label, url: v.url, mediaType: "video" as const }));
/** Bannière vidéo flottante. */
export const MIX_BANNER = pick(2).map(v => ({ id: `banner-mix-${v.label}`, label: v.label, url: v.url }));
