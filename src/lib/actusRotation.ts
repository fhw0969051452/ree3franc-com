/** Free, local ordering of the Actus archive: changes every day, upcoming news first. */
export type ShowcaseArticle = {
  slug: string; title: string; summary: string; content: string;
  image: string | null; images?: string[]; source: string; sourceUrl?: string; date: string | null;
};

const UPCOMING = /(prochain|prochainement|à venir|bientôt|annonc|sortie|date de|saison \d|trailer|teaser|bande-annonce|preview|2027|2028)/i;

export const isUpcoming = (a: Pick<ShowcaseArticle, "title" | "summary">) => UPCOMING.test(`${a.title} ${a.summary}`);

/** Deterministic shuffle seeded by a day key such as "2026-12-08". */
export function seededShuffle<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Recent upcoming news, then the rest of recent news, then the day's redistribution of archives. */
export function dailyRedistribution(articles: ShowcaseArticle[], dayKey: string, now = Date.now()): ShowcaseArticle[] {
  const week = 7 * 86400000;
  const recent = articles.filter((a) => a.date && now - Date.parse(a.date) < week);
  const older = articles.filter((a) => !recent.includes(a));
  const byDate = (x: ShowcaseArticle, y: ShowcaseArticle) => (Date.parse(y.date || "") || 0) - (Date.parse(x.date || "") || 0);
  return [
    ...recent.filter(isUpcoming).sort(byDate),
    ...recent.filter((a) => !isUpcoming(a)).sort(byDate),
    ...seededShuffle(older.filter(isUpcoming), dayKey),
    ...seededShuffle(older.filter((a) => !isUpcoming(a)), `${dayKey}-b`),
  ];
}
