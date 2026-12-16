/**
 * Liste du diaporama de fond gérée depuis la page admin (/admin/diaporama).
 * La configuration est partagée avec tous les visiteurs (table site_appearance,
 * ligne "background_scenes") ; les vidéos envoyées vont dans le stockage privé
 * "background-slideshow" et ne sont lisibles que lorsqu'elles sont publiées.
 */
import { supabase } from '@/integrations/supabase/client';
import {
  BACKGROUND_DEFERRED_THEMES,
  BACKGROUND_LEAD_SCENES,
  BACKGROUND_THEME_ROTATION,
  GENERATED_BACKGROUND_SCENES,
  getMixedBackgroundScenes,
  type BackgroundScene,
} from '@/lib/generatedBackgroundScenes';

export type UploadedBackgroundScene = {
  id: string;
  path: string;
  posterPath?: string;
  name: string;
  theme: string;
  added: number;
  hash?: string;
  size?: number;
};

export type BackgroundSlideshowMode = 'auto' | 'manual';

export type BackgroundSlideshowConfig = {
  mode: BackgroundSlideshowMode;
  /** Ordre choisi par l'administrateur (mode manuel). */
  order: string[];
  /** Vidéos d'origine retirées du diaporama (elles peuvent être remises). */
  hidden: string[];
  /** Permanent exclusions: never offered for restoration. */
  deleted?: string[];
  /** Thème modifié d'une vidéo d'origine. */
  themes: Record<string, string>;
  uploads: UploadedBackgroundScene[];
};

export const EMPTY_BACKGROUND_CONFIG: BackgroundSlideshowConfig = { mode: 'auto', order: [], hidden: [], themes: {}, uploads: [] };

export const BACKGROUND_BUCKET = 'background-slideshow';
export const BACKGROUND_SLIDESHOW_EVENT = 'central20158:background-slideshow';
const ROW = 'background_scenes';
const CACHE_KEY = 'central20158.background-slideshow.v1';
const URL_CACHE_KEY = 'central20158.background-slideshow.urls.v1';
const URL_TTL_S = 24 * 60 * 60;
/** Au-delà, la vidéo est acceptée mais l'administrateur est prévenu qu'elle chargera lentement. */
export const HEAVY_VIDEO_BYTES = 40 * 1024 * 1024;

const strings = (value: unknown) => Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];

export function normalizeBackgroundConfig(raw: unknown): BackgroundSlideshowConfig {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_BACKGROUND_CONFIG };
  const value = raw as Record<string, unknown>;
  const themes: Record<string, string> = {};
  if (value.themes && typeof value.themes === 'object') {
    Object.entries(value.themes as Record<string, unknown>).forEach(([id, theme]) => {
      if (typeof theme === 'string' && theme.trim()) themes[id] = theme.trim();
    });
  }
  const uploads = Array.isArray(value.uploads) ? value.uploads.flatMap((item): UploadedBackgroundScene[] => {
    if (!item || typeof item !== 'object') return [];
    const u = item as Record<string, unknown>;
    if (typeof u.id !== 'string' || typeof u.path !== 'string') return [];
    return [{
      id: u.id,
      path: u.path,
      posterPath: typeof u.posterPath === 'string' ? u.posterPath : undefined,
      name: typeof u.name === 'string' ? u.name : u.path,
      theme: typeof u.theme === 'string' && u.theme.trim() ? u.theme.trim() : 'divers',
      added: typeof u.added === 'number' ? u.added : 0,
      hash: typeof u.hash === 'string' ? u.hash : undefined,
      size: typeof u.size === 'number' ? u.size : undefined,
    }];
  }) : [];
  return {
    mode: value.mode === 'manual' ? 'manual' : 'auto',
    order: strings(value.order),
    hidden: strings(value.hidden),
    ...(Array.isArray(value.deleted) ? { deleted: strings(value.deleted) } : {}),
    themes,
    uploads,
  };
}

/** Entrée affichée dans la page admin : vidéo d'origine ou envoyée, visible ou retirée. */
export type BackgroundSlideshowEntry = BackgroundScene & { source: 'built-in' | 'upload'; name: string; hidden: boolean };

/**
 * Toutes les vidéos connues : celles d'origine (thème éventuellement modifié) puis celles envoyées.
 * Une vidéo envoyée n'a d'adresse qu'une fois son lien de lecture obtenu.
 */
export function listBackgroundEntries(
  config: BackgroundSlideshowConfig,
  urls: Record<string, string>,
  builtIns: readonly BackgroundScene[] = GENERATED_BACKGROUND_SCENES,
): BackgroundSlideshowEntry[] {
  const fromCode = builtIns.map((scene): BackgroundSlideshowEntry => ({
    ...scene,
    theme: config.themes[scene.id] ?? scene.theme,
    source: 'built-in',
    name: decodeURIComponent(scene.url.split('/').pop()?.split('?')[0] || scene.id),
    hidden: config.hidden.includes(scene.id),
  }));
  const uploaded = config.uploads.map((upload): BackgroundSlideshowEntry => ({
    id: upload.id,
    theme: upload.theme,
    url: urls[upload.path] ?? '',
    poster: (upload.posterPath && urls[upload.posterPath]) || '',
    added: upload.added,
    fresh: true,
    source: 'upload',
    name: upload.name,
    hidden: false,
  }));
  return [...fromCode, ...uploaded].filter(scene => !config.deleted?.includes(scene.id));
}

/** Vidéos réellement jouables : non retirées et avec une adresse. */
export function buildBackgroundScenes(
  config: BackgroundSlideshowConfig,
  urls: Record<string, string>,
  builtIns: readonly BackgroundScene[] = GENERATED_BACKGROUND_SCENES,
): BackgroundSlideshowEntry[] {
  return listBackgroundEntries(config, urls, builtIns).filter(scene => !scene.hidden && !!scene.url);
}

const recency = (scene: { added?: number; fresh?: boolean }) => scene.added ?? (scene.fresh ? 1 : 0);

/** Mode manuel : l'ordre de l'administrateur ; les vidéos absentes de cet ordre suivent, plus récentes d'abord. */
export function applyManualOrder<T extends { id: string; added?: number; fresh?: boolean }>(scenes: readonly T[], order: readonly string[]): T[] {
  const opening = BACKGROUND_LEAD_SCENES.slice(0, 3).filter(id => scenes.some(scene => scene.id === id));
  const priority = [...opening, ...order.filter(id => !opening.includes(id as typeof opening[number]))];
  const rank = new Map(priority.map((id, index) => [id, index]));
  const listed = scenes.filter(scene => rank.has(scene.id)).sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
  const rest = scenes.filter(scene => !rank.has(scene.id)).sort((a, b) => recency(b) - recency(a));
  return [...listed, ...rest];
}

// ---------- État partagé (navigateur) ----------

const readJson = <T,>(key: string): T | null => {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : null; } catch { return null; }
};

let config: BackgroundSlideshowConfig = normalizeBackgroundConfig(readJson(CACHE_KEY));
let signed: Record<string, { url: string; exp: number }> = (() => {
  const cached = readJson<Record<string, { url: string; exp: number }>>(URL_CACHE_KEY) ?? {};
  const minExp = Date.now() + 60 * 60 * 1000;
  return Object.fromEntries(Object.entries(cached).filter(([, v]) => v && typeof v.url === 'string' && v.exp > minExp));
})();

const emit = () => window.dispatchEvent(new Event(BACKGROUND_SLIDESHOW_EVENT));
const urlMap = () => Object.fromEntries(Object.entries(signed).map(([path, v]) => [path, v.url]));

export const getBackgroundSlideshowConfig = () => config;
export const getBackgroundMediaUrls = () => urlMap();

const setConfig = (next: BackgroundSlideshowConfig) => {
  config = next;
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  emit();
};

async function signMissing() {
  const paths = config.uploads.flatMap(u => [u.path, u.posterPath].filter((p): p is string => !!p)).filter(p => !signed[p]);
  if (!paths.length) return;
  const { data } = await supabase.storage.from(BACKGROUND_BUCKET).createSignedUrls(paths, URL_TTL_S);
  let changed = false;
  const exp = Date.now() + URL_TTL_S * 1000;
  data?.forEach(item => {
    if (item.path && item.signedUrl && !item.error) { signed[item.path] = { url: item.signedUrl, exp }; changed = true; }
  });
  if (!changed) return;
  try { localStorage.setItem(URL_CACHE_KEY, JSON.stringify(signed)); } catch { /* ignore */ }
  emit();
}

let loading: Promise<void> | null = null;
export const loadBackgroundSlideshowConfig = (force = false) => {
  if (loading && !force) return loading;
  loading = (async () => {
    const { data } = await supabase.from('site_appearance').select('value').eq('id', ROW).maybeSingle();
    if (data?.value) {
      const next = normalizeBackgroundConfig(data.value);
      if (JSON.stringify(next) !== JSON.stringify(config)) setConfig(next);
    } else if (JSON.stringify(config) !== JSON.stringify(EMPTY_BACKGROUND_CONFIG)) {
      setConfig({ ...EMPTY_BACKGROUND_CONFIG });
    }
    await signMissing();
  })().catch(() => { /* garde la liste en mémoire */ });
  return loading;
};

/** Vidéos à jouer chez ce visiteur, dans l'ordre choisi (manuel) ou mélangé par thème (auto). */
export function getConfiguredBackgroundScenes(renew = false): BackgroundSlideshowEntry[] {
  const scenes = buildBackgroundScenes(config, urlMap());
  return config.mode === 'manual' ? applyManualOrder(scenes, config.order) : getMixedBackgroundScenes(scenes, renew);
}

const ADMIN_ONLY = "Enregistrement refusé : connectez-vous avec un compte administrateur.";

export async function saveBackgroundSlideshowConfig(next: BackgroundSlideshowConfig): Promise<string | null> {
  const { error } = await supabase.from('site_appearance').upsert({ id: ROW, value: next as never, updated_at: new Date().toISOString() });
  if (error) return ADMIN_ONLY;
  setConfig(next);
  await signMissing();
  return null;
}

export const themeChoices = (current: BackgroundSlideshowConfig = config) => {
  const known = [...BACKGROUND_THEME_ROTATION, ...BACKGROUND_DEFERRED_THEMES] as string[];
  const extra = [...Object.values(current.themes), ...current.uploads.map(u => u.theme)].filter(t => !known.includes(t));
  return [...known, ...new Set(extra)];
};

const THEME_LABELS: Record<string, string> = {
  combat: 'Combat héroïnes', vaisseau: 'Vaisseau', heros: 'Héros', 'vaisseau-mer': 'Vaisseau mer', jetski: 'Jet ski', 'vaisseau-ville': 'Vaisseau ville',
  'vaisseau-ciel': 'Vaisseau ciel', voiture: 'Voiture', femme: 'Femme', ville: 'Ville', homme: 'Homme', loup: 'Loups (fin de cycle)',
};
export const themeLabel = (theme: string) => THEME_LABELS[theme] ?? theme.charAt(0).toUpperCase() + theme.slice(1);

async function fileHash(file: File) {
  try {
    const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch { return undefined; }
}

/** Première image de la vidéo, capturée dans le navigateur, sans aucun service extérieur. */
async function capturePoster(file: File): Promise<Blob | null> {
  const src = URL.createObjectURL(file);
  const video = document.createElement('video');
  try {
    video.muted = true; video.playsInline = true; video.preload = 'auto'; video.src = src;
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error('video'));
      setTimeout(() => reject(new Error('timeout')), 20000);
    });
    await new Promise<void>(resolve => {
      video.onseeked = () => resolve();
      setTimeout(resolve, 5000);
      video.currentTime = Math.min(0.5, (video.duration || 1) / 4);
    });
    const width = Math.min(1280, video.videoWidth || 1280);
    const height = Math.round((video.videoHeight || 720) * width / (video.videoWidth || 1280));
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    canvas.getContext('2d')?.drawImage(video, 0, 0, width, height);
    return await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.84));
  } catch {
    return null;
  } finally {
    video.removeAttribute('src'); video.load();
    URL.revokeObjectURL(src);
  }
}

const today = () => {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};

/** Ajoute une vidéo au diaporama : refuse les fichiers non vidéo et les doublons exacts. */
export async function uploadBackgroundVideo(file: File, theme: string): Promise<string | null> {
  if (!file.type.startsWith('video/')) return `« ${file.name} » n'est pas une vidéo.`;
  const hash = await fileHash(file);
  if (hash && config.uploads.some(u => u.hash === hash)) return `« ${file.name} » est déjà dans le diaporama.`;
  const ext = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
  const base = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `${base}.${ext}`;
  const { error } = await supabase.storage.from(BACKGROUND_BUCKET).upload(path, file, { contentType: file.type, cacheControl: '31536000' });
  if (error) return /exceed|size|large/i.test(error.message)
    ? `« ${file.name} » dépasse 150 Mo : compressez-la avant de l'envoyer.`
    : `Envoi de « ${file.name} » refusé : réservé aux administrateurs.`;
  let posterPath: string | undefined;
  const poster = await capturePoster(file);
  if (poster) {
    const candidate = `${base}.jpg`;
    const { error: posterError } = await supabase.storage.from(BACKGROUND_BUCKET).upload(candidate, poster, { contentType: 'image/jpeg', cacheControl: '31536000' });
    if (!posterError) posterPath = candidate;
  }
  const upload: UploadedBackgroundScene = { id: `admin-${base}`, path, posterPath, name: file.name, theme: theme || 'divers', added: today(), hash, size: file.size };
  const next = { ...config, uploads: [...config.uploads, upload], order: config.mode === 'manual' ? [upload.id, ...config.order] : config.order };
  const saveError = await saveBackgroundSlideshowConfig(next);
  if (saveError) await supabase.storage.from(BACKGROUND_BUCKET).remove([path, ...(posterPath ? [posterPath] : [])]);
  return saveError;
}

/** Retire une vidéo : celles envoyées sont supprimées, celles d'origine sont mises de côté. */
export async function deleteBackgroundScene(id: string): Promise<string | null> {
  const upload = config.uploads.find(u => u.id === id);
  const next: BackgroundSlideshowConfig = upload
    ? { ...config, uploads: config.uploads.filter(u => u.id !== id), order: config.order.filter(o => o !== id) }
    : { ...config, hidden: [...new Set([...config.hidden, id])], order: config.order.filter(o => o !== id) };
  const error = await saveBackgroundSlideshowConfig(next);
  if (!error && upload) {
    await supabase.storage.from(BACKGROUND_BUCKET).remove([upload.path, ...(upload.posterPath ? [upload.posterPath] : [])]);
    delete signed[upload.path];
    if (upload.posterPath) delete signed[upload.posterPath];
  }
  return error;
}

export const restoreBackgroundScene = (id: string) =>
  config.deleted?.includes(id) ? Promise.resolve("Cette vidéo a été retirée définitivement.") :
    saveBackgroundSlideshowConfig({ ...config, hidden: config.hidden.filter(h => h !== id) });

export function permanentlyExcludeBackgroundScene(current: BackgroundSlideshowConfig, id: string): BackgroundSlideshowConfig {
  return { ...current, deleted: [...new Set([...(current.deleted ?? []), id])],
    hidden: current.hidden.filter(value => value !== id), order: current.order.filter(value => value !== id),
    uploads: current.uploads.filter(value => value.id !== id) };
}

export const isBackgroundMediaDeleted = (url: string) => config.deleted?.includes(`media-url:${url}`) === true;
export const permanentlyDeleteBackgroundMedia = (url: string) => permanentlyDeleteBackgroundScene(`media-url:${url}`);

/** Uses the same admin-write policy as the slideshow editor; no anonymous bypass. */
export async function permanentlyDeleteBackgroundScene(id: string): Promise<string | null> {
  await loadBackgroundSlideshowConfig(true);
  const upload = config.uploads.find(value => value.id === id);
  const error = await saveBackgroundSlideshowConfig(permanentlyExcludeBackgroundScene(config, id));
  if (error || !upload) return error;
  const { error: storageError } = await supabase.storage.from(BACKGROUND_BUCKET).remove([upload.path, ...(upload.posterPath ? [upload.posterPath] : [])]);
  delete signed[upload.path];
  if (upload.posterPath) delete signed[upload.posterPath];
  return storageError ? "Vidéo retirée du site ; le fichier n’a pas pu être effacé du stockage." : null;
}

export function setBackgroundSceneTheme(id: string, theme: string) {
  const isUpload = config.uploads.some(u => u.id === id);
  return saveBackgroundSlideshowConfig(isUpload
    ? { ...config, uploads: config.uploads.map(u => u.id === id ? { ...u, theme } : u) }
    : { ...config, themes: { ...config.themes, [id]: theme } });
}
