export type FloatingVideoTrack = {
  id: string;
  title: string;
  artist: string;
  style: "hip-hop instrumental" | "dubstep";
  url: string;
  sourceUrl: string;
  licenseUrl: string;
};

export async function startFloatingVideoTrack(
  audio: Pick<HTMLAudioElement, "src" | "volume" | "play">,
  track: FloatingVideoTrack,
): Promise<{ playing: true } | { playing: false; error: unknown }> {
  audio.src = track.url;
  audio.volume = 0.4;
  try {
    await audio.play();
    return { playing: true };
  } catch (error) {
    return { playing: false, error };
  }
}

const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";
const BEATS_ITEM = "https://archive.org/details/DJIterateCodeBeats";
const BEATS_BASE = "https://archive.org/download/DJIterateCodeBeats";
const beatGroups = [
  { prefix: "Beat", count: 11 },
  { prefix: "Bent", count: 12 },
  { prefix: "Bleep", count: 15 },
] as const;

const instrumentalBeats: FloatingVideoTrack[] = beatGroups.flatMap(({ prefix, count }) =>
  Array.from({ length: count }, (_, index) => {
    const number = index + 1;
    const filename = `${prefix}_${number}.mp3`;
    return {
      id: `thomas-park-${prefix.toLowerCase()}-${number}`,
      title: `${prefix} ${number}`,
      artist: "DJ_Iterate (Thomas Park)",
      style: "hip-hop instrumental",
      url: `${BEATS_BASE}/${encodeURIComponent(filename)}`,
      sourceUrl: BEATS_ITEM,
      licenseUrl: LICENSE_URL,
    };
  }),
);

const dubstepTracks: FloatingVideoTrack[] = [
  {
    id: "dafuqex-dancefloor-destroyer",
    title: "Dancefloor Destroyer",
    artist: "Dafuqex",
    style: "dubstep",
    url: "https://archive.org/download/SRS02306/Dafuqex%20-%20The%20Supermarket%20Sunday%20Showdown%20-%2001%20Dancefloor%20Destroyer.mp3",
    sourceUrl: "https://archive.org/details/SRS02306",
    licenseUrl: LICENSE_URL,
  },
  {
    id: "dafuqex-zenkai-cyberoptic",
    title: "Cyberoptic",
    artist: "Dafuqex & Zenkai",
    style: "dubstep",
    url: "https://archive.org/download/SRS02306/Dafuqex%20%26%20Zenkai%20-%20The%20Supermarket%20Sunday%20Showdown%20-%2009%20Cyberoptic.mp3",
    sourceUrl: "https://archive.org/details/SRS02306",
    licenseUrl: LICENSE_URL,
  },
];

export const FLOATING_VIDEO_SOUNDTRACK: FloatingVideoTrack[] = [
  ...instrumentalBeats,
  ...dubstepTracks,
];

export function orderSoundtrackForVideo(context: string, random = Math.random): FloatingVideoTrack[] {
  const tracks = [...FLOATING_VIDEO_SOUNDTRACK];
  for (let index = tracks.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [tracks[index], tracks[swapIndex]] = [tracks[swapIndex], tracks[index]];
  }

  const preferredStyle = /action|combat|course|racing|sport|gaming|dubstep|jeu/i.test(context)
    ? "dubstep"
    : "hip-hop instrumental";
  return [
    ...tracks.filter((track) => track.style === preferredStyle),
    ...tracks.filter((track) => track.style !== preferredStyle),
  ];
}
