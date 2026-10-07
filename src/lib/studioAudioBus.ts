export type StudioAudioSnapshot = {
  playing: boolean;
  energy: number;
  genre: string;
  tone: "doux" | "fort" | null;
};

const snapshot: StudioAudioSnapshot = {
  playing: false,
  energy: 0,
  genre: "ambiance",
  tone: null,
};

export function updateStudioAudio(next: Partial<StudioAudioSnapshot>) {
  Object.assign(snapshot, next);
}

export function getStudioAudio(): Readonly<StudioAudioSnapshot> {
  return snapshot;
}