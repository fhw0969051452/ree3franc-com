/** Vidéos importées depuis Drive (hébergées dans public/), de la plus récente (d001) à la moins récente. */
export const DRIVE_MIX_VIDEOS = Array.from({ length: 30 }, (_, i) => {
  const n = String(i + 1).padStart(3, "0");
  return { id: `banner-drive-d${n}`, label: `d${n}`, url: `/media/drive-mix/d${n}.mp4` };
});
