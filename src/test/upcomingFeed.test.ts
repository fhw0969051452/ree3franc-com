import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  COUNTDOWN_CACHE_KEY,
  COUNTDOWN_RETRY_BASE_MS,
  COUNTDOWN_RETRY_MAX_MS,
  fetchUpcomingPage,
  loadUpcoming,
  readCountdownCache,
  retryDelay,
  shouldReplaceCache,
  type PageResult,
  type UpcomingMedia,
} from "@/lib/upcomingFeed";

const media = (id: number, airingAt = 1000 + id): UpcomingMedia => ({
  id,
  title: { romaji: `Titre ${id}` },
  coverImage: {},
  nextAiringEpisode: { airingAt, episode: 1, timeUntilAiring: 10 },
  trailer: { id: `yt${id}`, site: "youtube" },
});
const ok = (...ids: number[]): PageResult => ({ ok: true, media: ids.map((id) => media(id)) });
const noPause = () => Promise.resolve();

describe("flux Prochainement", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("distingue une fin de liste d'une erreur", async () => {
    const outcome = await loadUpcoming(() => {}, undefined, async (page) => (page === 1 ? ok(1, 2) : ok()), noPause);
    expect(outcome.complete).toBe(true);
    expect(outcome.list.map((m) => m.id)).toEqual([1, 2]);
  });

  it("une page en erreur ne passe plus pour la fin de la liste", async () => {
    const outcome = await loadUpcoming(
      () => {},
      undefined,
      async (page) => (page === 1 ? ok(1) : page === 2 ? { ok: false } : ok(3)),
      noPause,
    );
    expect(outcome.complete).toBe(false);
    expect(outcome.failedPages).toBeGreaterThan(0);
    expect(outcome.list.map((m) => m.id)).toEqual([1, 3]);
  });

  it("n'arrête pas le chargement quand une page échoue dans un lot", async () => {
    const asked: number[] = [];
    await loadUpcoming(() => {}, undefined, async (page) => { asked.push(page); return page === 1 ? { ok: false } : page <= 6 ? ok(page) : ok(); }, noPause);
    expect(Math.max(...asked)).toBeGreaterThanOrEqual(5);
  });

  it("ignore les titres sans prochain épisode et les doublons", async () => {
    const noEpisode = { ...media(9), nextAiringEpisode: undefined };
    const outcome = await loadUpcoming(() => {}, undefined, async (page) => (page === 1 ? { ok: true, media: [media(1), media(1), noEpisode] } : ok()), noPause);
    expect(outcome.list.map((m) => m.id)).toEqual([1]);
  });

  it("trie par prochaine diffusion et publie les résultats partiels", async () => {
    const partials: number[] = [];
    const outcome = await loadUpcoming((list) => partials.push(list.length), undefined, async (page) => (page === 1 ? { ok: true, media: [media(2, 3000), media(1, 1000)] } : ok()), noPause);
    expect(outcome.list.map((m) => m.id)).toEqual([1, 2]);
    expect(partials.length).toBeGreaterThan(0);
  });

  it("garde la liste en cache quand le chargement est partiel et plus court", () => {
    const cached = [media(1), media(2), media(3)];
    expect(shouldReplaceCache(cached, { list: [media(1)], complete: false, failedPages: 1 })).toBe(false);
    expect(shouldReplaceCache(cached, { list: [media(1)], complete: true, failedPages: 0 })).toBe(true);
    expect(shouldReplaceCache(cached, { list: [media(1), media(2), media(3), media(4)], complete: false, failedPages: 1 })).toBe(true);
    expect(shouldReplaceCache([], { list: [], complete: true, failedPages: 0 })).toBe(false);
  });

  it("attend de plus en plus longtemps avant de réessayer, avec un plafond", () => {
    expect(retryDelay(0)).toBe(COUNTDOWN_RETRY_BASE_MS);
    expect(retryDelay(1)).toBe(COUNTDOWN_RETRY_BASE_MS * 2);
    expect(retryDelay(2)).toBe(COUNTDOWN_RETRY_BASE_MS * 4);
    expect(retryDelay(30)).toBe(COUNTDOWN_RETRY_MAX_MS);
  });

  it("respecte le délai demandé par le serveur sans dépasser le plafond", () => {
    expect(retryDelay(0, 30000)).toBe(30000);
    expect(retryDelay(0, 10 * 60 * 1000)).toBe(COUNTDOWN_RETRY_MAX_MS);
  });

  it("traite la limite de requêtes comme un échec avec son délai", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("", { status: 429, headers: { "Retry-After": "7" } }));
    expect(await fetchUpcomingPage(1)).toEqual({ ok: false, retryAfterMs: 7000 });
  });

  it("traite une erreur réseau ou une réponse invalide comme un échec", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("réseau"));
    expect(await fetchUpcomingPage(1)).toEqual({ ok: false });
    spy.mockResolvedValueOnce(new Response(JSON.stringify({ errors: [{ message: "x" }] }), { status: 200 }));
    expect(await fetchUpcomingPage(1)).toEqual({ ok: false });
    spy.mockResolvedValueOnce(new Response("{}", { status: 200 }));
    expect(await fetchUpcomingPage(1)).toEqual({ ok: false });
  });

  it("lit une page valide, y compris une page vide", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ data: { Page: { media: [] } } }), { status: 200 }));
    expect(await fetchUpcomingPage(3)).toEqual({ ok: true, media: [] });
  });

  it("relit le cache existant, et ignore un cache illisible", () => {
    localStorage.setItem(COUNTDOWN_CACHE_KEY, JSON.stringify([media(5)]));
    expect(readCountdownCache().map((m) => m.id)).toEqual([5]);
    localStorage.setItem(COUNTDOWN_CACHE_KEY, "pas du json");
    expect(readCountdownCache()).toEqual([]);
  });
});
