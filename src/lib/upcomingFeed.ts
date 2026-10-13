// Flux AniList de la page « Prochainement » : un seul chargement à la fois, relancé tout seul
// après une erreur ou une limite de requêtes, sans jamais remplacer une liste complète par une partielle.
import { useCallback, useEffect, useRef, useState } from "react";

export type UpcomingMedia = {
  id: number;
  title: { romaji?: string; english?: string };
  coverImage: { extraLarge?: string; large?: string; color?: string };
  bannerImage?: string;
  nextAiringEpisode?: { airingAt: number; episode: number; timeUntilAiring: number };
  genres?: string[];
  format?: string;
  episodes?: number;
  averageScore?: number;
  description?: string;
  studios?: { nodes?: { name?: string }[] };
  duration?: number;
  season?: string;
  seasonYear?: number;
  trailer?: { id?: string; site?: string } | null;
};

export const COUNTDOWN_CACHE_KEY = "lovanet.cache.countdown.v2";
export const COUNTDOWN_REFRESH_MS = 3 * 60 * 1000;
export const COUNTDOWN_RETRY_BASE_MS = 4000;
export const COUNTDOWN_RETRY_MAX_MS = 2 * 60 * 1000;
const ENDPOINT = "https://graphql.anilist.co";
const PAGES = 20;
const BATCH = 4;
const PER_PAGE = 50;

export const COUNTDOWN_QUERY = `
query ($page: Int, $perPage: Int) {
  Page(page: $page, perPage: $perPage) {
    media(type: ANIME, status: RELEASING, sort: POPULARITY_DESC, isAdult: false) {
      id
      title { romaji english }
      coverImage { extraLarge large color }
      bannerImage
      nextAiringEpisode { airingAt episode timeUntilAiring }
      genres
      format
      episodes
      duration
      season
      seasonYear
      averageScore
      description(asHtml: false)
      studios(isMain: true) { nodes { name } }
      trailer { id site }
    }
  }
}`;

/** Une page vide est une vraie fin de liste ; une erreur est un échec à relancer. */
export type PageResult = { ok: true; media: UpcomingMedia[] } | { ok: false; retryAfterMs?: number };

export async function fetchUpcomingPage(page: number, signal?: AbortSignal): Promise<PageResult> {
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query: COUNTDOWN_QUERY, variables: { page, perPage: PER_PAGE } }),
      signal,
    });
    if (response.status === 429) {
      const seconds = Number(response.headers.get("Retry-After"));
      return { ok: false, retryAfterMs: Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : undefined };
    }
    if (!response.ok) return { ok: false };
    const json = await response.json();
    if (json?.errors?.length || !Array.isArray(json?.data?.Page?.media)) return { ok: false };
    return { ok: true, media: json.data.Page.media as UpcomingMedia[] };
  } catch {
    return { ok: false };
  }
}

export const sortByAiring = (list: UpcomingMedia[]) =>
  [...list].sort((a, b) => (a.nextAiringEpisode?.airingAt ?? 0) - (b.nextAiringEpisode?.airingAt ?? 0));

/** Attente croissante : 4 s, 8 s, 16 s… plafonnée à 2 min. Le délai du serveur prime s'il existe. */
export const retryDelay = (attempt: number, serverMs?: number) =>
  Math.min(COUNTDOWN_RETRY_MAX_MS, Math.max(serverMs ?? 0, COUNTDOWN_RETRY_BASE_MS * 2 ** Math.max(0, attempt)));

export type LoadOutcome = { list: UpcomingMedia[]; complete: boolean; failedPages: number; retryAfterMs?: number };

/** Charge toutes les pages ; `complete` n'est vrai que si aucune page n'a échoué. */
export async function loadUpcoming(
  onPartial: (list: UpcomingMedia[]) => void,
  signal?: AbortSignal,
  fetchPage: typeof fetchUpcomingPage = fetchUpcomingPage,
  pause: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
): Promise<LoadOutcome> {
  const dedup = new Map<number, UpcomingMedia>();
  let failedPages = 0;
  let retryAfterMs: number | undefined;
  for (let start = 1; start <= PAGES; start += BATCH) {
    if (signal?.aborted) break;
    const pages = Array.from({ length: Math.min(BATCH, PAGES - start + 1) }, (_, i) => start + i);
    const results = await Promise.all(pages.map((page) => fetchPage(page, signal)));
    let reachedEnd = false;
    for (const result of results) {
      if (result.ok === false) {
        failedPages += 1;
        if (result.retryAfterMs) retryAfterMs = Math.max(retryAfterMs ?? 0, result.retryAfterMs);
        continue;
      }
      if (!result.media.length) reachedEnd = true;
      for (const media of result.media) {
        if (media.nextAiringEpisode?.airingAt && !dedup.has(media.id)) dedup.set(media.id, media);
      }
    }
    if (dedup.size) onPartial(sortByAiring([...dedup.values()]));
    if (reachedEnd) break;
    await pause(120);
  }
  return { list: sortByAiring([...dedup.values()]), complete: failedPages === 0, failedPages, retryAfterMs };
}

export const readCountdownCache = (): UpcomingMedia[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(COUNTDOWN_CACHE_KEY) || "null");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeCountdownCache = (list: UpcomingMedia[]) => {
  try {
    localStorage.setItem(COUNTDOWN_CACHE_KEY, JSON.stringify(list));
    localStorage.removeItem("lovanet.cache.countdown");
  } catch {
    /* cache optionnel */
  }
};

/** Un chargement partiel ne remplace jamais une liste en cache plus complète. */
export const shouldReplaceCache = (cached: UpcomingMedia[], outcome: LoadOutcome) =>
  outcome.list.length > 0 && (outcome.complete || outcome.list.length >= cached.length);

export type FeedStatus = "loading" | "ready" | "retrying" | "offline";

export function useUpcomingFeed() {
  const [items, setItems] = useState<UpcomingMedia[]>(readCountdownCache);
  const [status, setStatus] = useState<FeedStatus>(items.length ? "ready" : "loading");
  const [attempt, setAttempt] = useState(0);
  const running = useRef(false);
  const generation = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const timer = useRef<number | undefined>();
  const attempts = useRef(0);

  const clearTimer = () => {
    if (timer.current !== undefined) window.clearTimeout(timer.current);
    timer.current = undefined;
  };

  const refresh = useCallback(async (force = false) => {
    if (running.current) return;
    if (!force && typeof navigator !== "undefined" && navigator.onLine === false) {
      setStatus((current) => (current === "loading" ? "offline" : current));
      return;
    }
    running.current = true;
    clearTimer();
    const mine = ++generation.current;
    controller.current = new AbortController();
    const { signal } = controller.current;
    try {
      const outcome = await loadUpcoming((partial) => {
        if (mine !== generation.current) return;
        setItems(partial);
        setStatus("ready");
      }, signal);
      if (signal.aborted || mine !== generation.current) return;
      const cached = readCountdownCache();
      if (shouldReplaceCache(cached, outcome)) {
        setItems(outcome.list);
        writeCountdownCache(outcome.list);
      } else if (cached.length) {
        setItems(cached);
      }
      if (outcome.complete) {
        attempts.current = 0;
        setAttempt(0);
        setStatus("ready");
      } else {
        const delay = retryDelay(attempts.current, outcome.retryAfterMs);
        attempts.current += 1;
        setAttempt(attempts.current);
        setStatus(outcome.list.length || cached.length ? "ready" : "retrying");
        timer.current = window.setTimeout(() => void refresh(true), delay);
      }
    } finally {
      if (mine === generation.current) running.current = false;
    }
  }, []);

  useEffect(() => {
    void refresh();
    const interval = window.setInterval(() => void refresh(), COUNTDOWN_REFRESH_MS);
    const onFocus = () => void refresh();
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    const onOnline = () => { attempts.current = 0; void refresh(true); };
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      generation.current += 1;
      running.current = false;
      controller.current?.abort();
      clearTimer();
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const retryNow = useCallback(() => {
    attempts.current = 0;
    setAttempt(0);
    setStatus((current) => (current === "ready" ? current : "loading"));
    void refresh(true);
  }, [refresh]);

  return { items, status, attempt, loading: status === "loading", retryNow };
}
