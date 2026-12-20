import { supabase } from "@/integrations/supabase/client";
import { idbGet, idbSet } from "./animeCache";

export type MusicTrack = {
  id: string;
  title: string;
  artist: string;
  genre: string;
  url: string;
  source: "archive" | "cloud" | "local";
  /** Format du fichier : les fichiers vidéo sont lus dans le même lecteur que les musiques. */
  kind?: "audio" | "video";
};

export type MusicGenre = {
  id: string;
  label: string;
  query: string;
};

/** Genres d'ambiance libres de droits (netlabels / Creative Commons). */
/** Ordre d'affichage : imports récents d'abord, Celtique en dernier. */
export const MUSIC_GENRES: MusicGenre[] = [
  { id: "rock-orchestre", label: "Rock Orchestre", query: "symphonic rock OR orchestral rock OR progressive rock OR epic rock" },
  { id: "opera-rock", label: "Opéra Rock", query: "rock opera OR operatic OR theatrical OR classical crossover" },
  { id: "metal-orchestre", label: "Métal Orchestre", query: "symphonic metal OR orchestral metal OR epic metal OR power metal" },
  { id: "voix-feminine", label: "Rock Voix Féminine", query: "female fronted OR female vocals OR soprano OR female rock" },
  { id: "voix-masculine", label: "Rock Voix Masculine", query: "male vocals OR baritone OR tenor OR male rock" },
  { id: "dubstep", label: "Dubstep", query: "dubstep OR bass OR drumandbass" },
  { id: "ambiance", label: "Ambiance", query: "ambient OR atmospheric OR drone" },
  { id: "electro", label: "Electro", query: "electronic OR techno OR house" },
  { id: "pop", label: "Pop", query: "pop OR synthpop OR indie" },
  { id: "jazz", label: "Jazz", query: "jazz OR swing OR blues" },
  { id: "lofi", label: "Lo-Fi", query: "lofi OR chillout OR downtempo" },
  { id: "rock", label: "Rock", query: "rock OR metal OR punk" },
  { id: "classique", label: "Classique", query: "classical OR piano OR orchestral" },
  { id: "cinema", label: "Cinéma", query: "soundtrack OR cinematic OR epic" },
  { id: "celtique", label: "Celtique", query: "celtic OR folk OR irish" },
];

const SEARCH_ENDPOINT = "https://archive.org/advancedsearch.php";
const ITEMS_PER_PAGE = 24;
const MAX_TRACKS_PER_ITEM = 4;

type ArchiveDoc = { identifier: string; title?: string; creator?: string | string[] };

function cleanTitle(name: string) {
  return decodeURIComponent(name)
    .replace(/\.mp3$/i, "")
    .replace(/^\d+[\s._-]+/, "")
    .replace(/_/g, " ")
    .trim();
}

async function expandItem(doc: ArchiveDoc, genre: string): Promise<MusicTrack[]> {
  try {
    const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(doc.identifier)}`);
    if (!res.ok) return [];
    const data = await res.json();
    const files: any[] = Array.isArray(data?.files) ? data.files : [];
    const artist = Array.isArray(doc.creator) ? doc.creator[0] : doc.creator || "Artiste libre de droits";
    return files
      .filter((f) => typeof f?.name === "string" && /\.mp3$/i.test(f.name) && /mp3/i.test(f?.format || ""))
      .slice(0, MAX_TRACKS_PER_ITEM)
      .map((f) => ({
        id: `${doc.identifier}/${f.name}`,
        title: (typeof f.title === "string" && f.title.trim()) || cleanTitle(f.name),
        artist,
        genre,
        url: `https://archive.org/download/${encodeURIComponent(doc.identifier)}/${encodeURIComponent(f.name)}`,
        source: "archive" as const,
      }));
  } catch {
    return [];
  }
}

const TRACKS_PREFIX = "music:tracks:v2:";
const memoryCache = new Map<string, MusicTrack[]>();

/** Celtique : on écarte les 200 premières musiques de la source (affichées en dernier). */
const CELTIQUE_ID = "celtique";
const CELTIQUE_SKIP_TRACKS = 200;
const CELTIQUE_SKIP_KEY = "music:celtique:skip:v1";
type CeltiqueSkip = { page: number; drop: number };

/** Détermine (une fois, en cache local) la page source où commencent les musiques après les 200 premières. */
async function getCeltiqueSkip(): Promise<CeltiqueSkip> {
  const cached = await idbGet<CeltiqueSkip>(CELTIQUE_SKIP_KEY);
  if (cached && cached.page >= 1) return cached;
  let acc = 0;
  for (let p = 1; p <= 15; p++) {
    const batch = await requestGenreTracks(CELTIQUE_ID, p, "");
    if (!batch.length) break;
    acc += batch.length;
    if (acc >= CELTIQUE_SKIP_TRACKS) {
      const info: CeltiqueSkip = { page: p, drop: CELTIQUE_SKIP_TRACKS - (acc - batch.length) };
      await idbSet(CELTIQUE_SKIP_KEY, info);
      return info;
    }
  }
  return { page: 1, drop: 0 };
}

function cacheKey(genreId: string, page: number, search: string) {
  return `${TRACKS_PREFIX}${genreId}|${page}|${search.trim().toLowerCase()}`;
}

/** Playlist déjà enregistrée sur l'appareil : affichage immédiat, sans attendre la source. */
export async function getStoredGenreTracks(genreId: string, page = 1, search = ""): Promise<MusicTrack[]> {
  const key = cacheKey(genreId, page, search);
  const hit = memoryCache.get(key);
  if (hit) return hit;
  const stored = (await idbGet<MusicTrack[]>(key)) ?? [];
  if (stored.length) memoryCache.set(key, stored);
  return stored;
}

async function requestGenreTracks(
  genreId: string,
  page: number,
  search: string,
  rawCeltique = false,
): Promise<MusicTrack[]> {
  const genre = MUSIC_GENRES.find((g) => g.id === genreId) || MUSIC_GENRES[0];
  const shouldSkipCeltique = genreId === CELTIQUE_ID && !search.trim() && !rawCeltique;
  let sourcePage = page;
  let drop = 0;
  if (shouldSkipCeltique) {
    const skip = await getCeltiqueSkip();
    sourcePage = skip.page + page - 1;
    drop = page === 1 ? skip.drop : 0;
  }
  const terms = search.trim()
    ? `mediatype:(audio) AND collection:(netlabels) AND (${search.trim().replace(/[():]/g, " ")})`
    : `mediatype:(audio) AND collection:(netlabels) AND subject:(${genre.query})`;
  const params = new URLSearchParams();
  params.set("q", terms);
  params.append("fl[]", "identifier");
  params.append("fl[]", "title");
  params.append("fl[]", "creator");
  params.set("rows", String(ITEMS_PER_PAGE));
  params.set("page", String(sourcePage));
  params.set("output", "json");
  const res = await fetch(`${SEARCH_ENDPOINT}?${params.toString()}`);
  if (!res.ok) return [];
  const json = await res.json();
  const docs: ArchiveDoc[] = json?.response?.docs || [];
  const groups = await Promise.all(docs.map((d) => expandItem(d, genre.id)));
  const seen = new Set<string>();
  const tracks = groups.flat().filter((t) => {
    if (seen.has(t.id)) return false;
    seen.add(t.id);
    return true;
  });
  return drop ? tracks.slice(drop) : tracks;
}

/**
 * Charge une page de titres. La copie locale est renvoyée immédiatement quand
 * elle existe, et la source est interrogée en arrière-plan (onRefresh) pour
 * compléter la liste sans faire attendre l'écran.
 */
export async function fetchGenreTracks(
  genreId: string,
  page = 1,
  search = "",
  onRefresh?: (tracks: MusicTrack[]) => void,
): Promise<MusicTrack[]> {
  const key = cacheKey(genreId, page, search);
  const stored = await getStoredGenreTracks(genreId, page, search);

  const refresh = requestGenreTracks(genreId, page, search)
    .then((fresh) => {
      if (fresh.length) {
        memoryCache.set(key, fresh);
        void idbSet(key, fresh);
      }
      return fresh.length ? fresh : stored;
    })
    .catch(() => stored);

  if (stored.length) {
    if (onRefresh) void refresh.then((list) => { if (list !== stored) onRefresh(list); });
    return stored;
  }
  return refresh;
}

/** Précharge en fond la première page de chaque ambiance : changement de filtre instantané. */
export async function prefetchAllGenres(): Promise<void> {
  for (const genre of MUSIC_GENRES) {
    const existing = await getStoredGenreTracks(genre.id, 1, "");
    if (existing.length) continue;
    try {
      const fresh = await requestGenreTracks(genre.id, 1, "");
      if (fresh.length) {
        memoryCache.set(cacheKey(genre.id, 1, ""), fresh);
        await idbSet(cacheKey(genre.id, 1, ""), fresh);
      }
    } catch {
      /* source indisponible : on garde ce qui existe */
    }
  }
}

/** Titres publiés dans la bibliothèque du site (envoyés par l'équipe). */
export async function fetchCloudTracks(): Promise<MusicTrack[]> {
  const { data, error } = await supabase
    .from("music_tracks")
    .select("id,title,artist,genre,url")
    .eq("is_published", true)
    .order("created_at", { ascending: false })
    .limit(300);
  if (error || !data) return getStoredCloudTracks();
  const tracks = await Promise.all(
    data.map(async (row) => {
      let url = row.url;
      if (!/^https?:/i.test(url)) {
        const { data: signed } = await supabase.storage.from("music").createSignedUrl(url, 60 * 5);
        url = signed?.signedUrl || "";
      }
      return {
        id: row.id,
        title: row.title,
        artist: row.artist === "Bibliothèque Central 20158" ? "Bibliothèque GTGWHTE" : row.artist || "Bibliothèque GTGWHTE",
        genre: row.genre || "ambiance",
        url,
        source: "cloud" as const,
      };
    }),
  );
  const list = tracks.filter((t) => t.url);
  if (list.length) void idbSet("music:cloud:v1", list);
  return list;
}

/** Copie locale de la bibliothèque du site, disponible sans réseau. */
export async function getStoredCloudTracks(): Promise<MusicTrack[]> {
  const tracks = (await idbGet<MusicTrack[]>("music:cloud:v1")) ?? [];
  return tracks.map((track) => track.artist === "Bibliothèque Central 20158"
    ? { ...track, artist: "Bibliothèque GTGWHTE" }
    : track);
}

/** Envoi admin : le fichier rejoint la bibliothèque partagée du site. */
export async function uploadCloudTrack(file: File, genre: string, artist: string) {
  const safeName = file.name.replace(/[^\w.\-]+/g, "_");
  const path = `${genre}/${Date.now()}-${safeName}`;
  const { error: upErr } = await supabase.storage.from("music").upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type || "audio/mpeg",
  });
  if (upErr) throw upErr;
  const { data: userData } = await supabase.auth.getUser();
  const { error } = await supabase.from("music_tracks").insert({
    title: cleanTitle(file.name),
    artist: artist || "Bibliothèque GTGWHTE",
    genre,
    url: path,
    source: "upload",
    uploaded_by: userData.user?.id ?? null,
  });
  if (error) throw error;
}

/** Ajout visiteur : lecture locale immédiate, aucun envoi sur le serveur. */
export function makeLocalTrack(file: File): MusicTrack {
  return {
    id: `local-${file.name}-${file.size}`,
    title: cleanTitle(file.name),
    artist: "Mon fichier",
    genre: "local",
    url: URL.createObjectURL(file),
    source: "local",
    kind: file.type.startsWith("video/") ? "video" : "audio",
  };
}