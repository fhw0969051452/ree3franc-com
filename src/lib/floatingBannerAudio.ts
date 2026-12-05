const DATABASE_NAME = "central20158-floating-banner-audio";
const STORE_NAME = "tracks";
const TRACK_KEY = "current";

type StoredTrack = { blob: Blob; name: string; type: string };

export function isSupportedAudioFile(file: File): boolean {
  return file.type.startsWith("audio/") || file.type.startsWith("video/")
    || /\.(aac|flac|m4a|mp3|oga|ogg|opus|wav|weba|webm|mp4|m4v|mov|mkv|avi|ts)$/i.test(file.name);
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("Le stockage audio local n’est pas disponible dans ce navigateur."));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Impossible d’ouvrir le stockage audio local."));
  });
}

export async function saveFloatingBannerAudio(file: File): Promise<void> {
  if (!isSupportedAudioFile(file)) throw new Error("Choisissez un fichier reconnu (MP3, M4A, OGG, WAV, MP4 ou autre format lu par le navigateur).");
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put({ blob: file, name: file.name, type: file.type } satisfies StoredTrack, TRACK_KEY);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Impossible d’enregistrer la piste audio sur cet appareil."));
    transaction.onabort = () => reject(transaction.error ?? new Error("L’enregistrement audio a été interrompu."));
  }).finally(() => database.close());
}

export async function loadFloatingBannerAudio(): Promise<StoredTrack | null> {
  const database = await openDatabase();
  try {
    return await new Promise<StoredTrack | null>((resolve, reject) => {
      const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(TRACK_KEY);
      request.onsuccess = () => resolve((request.result as StoredTrack | undefined) ?? null);
      request.onerror = () => reject(request.error ?? new Error("Impossible de lire la piste audio locale."));
    });
  } finally {
    database.close();
  }
}

export async function clearFloatingBannerAudio(): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).delete(TRACK_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Impossible de supprimer la piste audio locale."));
      transaction.onabort = () => reject(transaction.error ?? new Error("La suppression audio a été interrompue."));
    });
  } finally {
    database.close();
  }
}
