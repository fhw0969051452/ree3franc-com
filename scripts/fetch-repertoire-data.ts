// One-off / occasional refresh of the large repertoire catalogue cache
// (scripts/data/repertoire-<source>.json). Pages are generated offline from this cache.
// Usage: bunx tsx scripts/fetch-repertoire-data.ts anime|series|films
import { writeFileSync, mkdirSync, existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

type Item = { title: string; year?: string; summary?: string; image: string; genre: string; trailer?: string; kind: string };
const DIR = resolve("scripts/data"); mkdirSync(DIR, { recursive: true });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const strip = (s: string | null = "") => (s ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 300);
const save = (name: string, items: Item[]) => {
  const slim = items.slice(0, 40000).map((i) => ({ ...i, summary: i.summary?.slice(0, 140) }));
  for (const f of readdirSync(DIR)) if (f.startsWith(`repertoire-${name}`) && f.endsWith(".json") && /^repertoire-[a-z-]+?(-\d+)?\.json$/.test(f) && f.replace(/-\d+\.json$|\.json$/, "") === `repertoire-${name}`) rmSync(resolve(DIR, f));
  for (let k = 0; k * 6000 < slim.length; k++) writeFileSync(resolve(DIR, `repertoire-${name}-${k + 1}.json`), JSON.stringify(slim.slice(k * 6000, (k + 1) * 6000)));
};

async function anime() {
  const out: Item[] = []; const seen = new Set<number>();
  const q = `query($p:Int){Page(page:$p,perPage:50){pageInfo{hasNextPage} media(sort:POPULARITY_DESC,type:ANIME,isAdult:false){id title{english romaji} description(asHtml:false) coverImage{extraLarge large} seasonYear format genres trailer{id site}}}}`;
  for (let p = 1; p <= 420; p++) {
    let j: any;
    for (let t = 0; t < 5; t++) {
      const r = await fetch("https://graphql.anilist.co", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ query: q, variables: { p } }) });
      if (r.status === 429) { await sleep(65000); continue; }
      j = await r.json(); break;
    }
    const media = j?.data?.Page?.media ?? [];
    for (const m of media) {
      if (seen.has(m.id) || !m.coverImage?.extraLarge) continue; seen.add(m.id);
      out.push({ title: m.title.english || m.title.romaji, year: m.seasonYear ? String(m.seasonYear) : undefined, summary: strip(m.description), image: m.coverImage.extraLarge, genre: m.genres?.[0] || "Anime", trailer: m.trailer?.site === "youtube" ? `https://www.youtube.com/watch?v=${m.trailer.id}` : undefined, kind: m.format === "MOVIE" ? "film-anime" : "serie-anime" });
    }
    if (p % 10 === 0) { save("anime", out); console.log("anime page", p, out.length); }
    if (!j?.data?.Page?.pageInfo?.hasNextPage) break;
    await sleep(2100);
  }
  save("anime", out);
}

async function series() {
  const out: Item[] = [];
  for (let p = 0; p < 400; p++) {
    const r = await fetch(`https://api.tvmaze.com/shows?page=${p}`);
    if (r.status === 404) break;
    if (r.status === 429) { await sleep(5000); p--; continue; }
    const j = await r.json();
    for (const s of j) {
      if (!s.image?.medium || s.type === "Animation" || (s.genres || []).includes("Anime")) continue;
      out.push({ title: s.name, year: s.premiered?.slice(0, 4), summary: strip(s.summary), image: s.image.original, genre: s.genres?.[0] || s.type || "Série", trailer: s.officialSite || undefined, kind: "serie" });
    }
    if (p % 20 === 0) { save("series", out); console.log("series page", p, out.length); }
    await sleep(600);
  }
  save("series", out);
}

async function cinemeta(type: "movie" | "series", name: string, kind: string) {
  const out: Item[] = []; const seen = new Set<string>();
  const genres = ["Action","Adventure","Biography","Comedy","Crime","Documentary","Drama","Family","Fantasy","History","Horror","Mystery","Romance","Sci-Fi","Sport","Thriller","War","Western"];
  for (const g of genres) {
    for (let skip = 0; skip < 6000; skip += 50) {
      let metas: any[] = [];
      try { const r = await fetch(`https://cinemeta-catalogs.strem.io/top/catalog/${type}/top/genre=${g}&skip=${skip}.json`, { headers: { "User-Agent": "Mozilla/5.0" } }); metas = (await r.json()).metas ?? []; } catch { break; }
      if (!metas.length) break;
      for (const m of metas) {
        if (!m.poster || !m.name || seen.has(m.imdb_id || m.id)) continue; seen.add(m.imdb_id || m.id);
        if ((m.genres || []).includes("Animation") && type === "series") continue;
        const yt = m.trailers?.[0]?.source;
        out.push({ title: m.name, year: String(m.releaseInfo || "").slice(0, 4) || undefined, summary: strip(m.description), image: m.poster, genre: g, trailer: yt ? `https://www.youtube.com/watch?v=${yt}` : undefined, kind });
      }
      await sleep(250);
    }
    save(name, out); console.log(name, g, out.length);
  }
  save(name, out);
}
const films = () => cinemeta("movie", "films", "film");
const seriesTrailers = () => cinemeta("series", "series-trailers", "serie");

async function animeByYear() {
  const out: Item[] = []; const seen = new Set<number>();
  const q = `query($p:Int,$y:Int){Page(page:$p,perPage:50){pageInfo{hasNextPage} media(sort:POPULARITY_DESC,type:ANIME,isAdult:false,seasonYear:$y){id title{english romaji} description(asHtml:false) coverImage{extraLarge large} seasonYear format genres trailer{id site}}}}`;
  for (let y = 2027; y >= 1960; y--) for (let p = 1; p <= 100; p++) {
    let j: any;
    for (let t = 0; t < 5; t++) {
      const r = await fetch("https://graphql.anilist.co", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ query: q, variables: { p, y } }) });
      if (r.status === 429) { await sleep(65000); continue; }
      j = await r.json(); break;
    }
    for (const m of j?.data?.Page?.media ?? []) {
      if (seen.has(m.id) || !m.coverImage?.extraLarge) continue; seen.add(m.id);
      out.push({ title: m.title.english || m.title.romaji, year: String(m.seasonYear), summary: strip(m.description), image: m.coverImage.extraLarge, genre: m.genres?.[0] || "Anime", trailer: m.trailer?.site === "youtube" ? `https://www.youtube.com/watch?v=${m.trailer.id}` : undefined, kind: m.format === "MOVIE" ? "film-anime" : "serie-anime" });
    }
    await sleep(2100);
    if (!j?.data?.Page?.pageInfo?.hasNextPage) { save("anime", out); console.log("anime", y, out.length); break; }
  }
  save("anime", out);
}

const which = process.argv[2];
({ anime: animeByYear, series, films, seriesTrailers } as Record<string, () => Promise<void>>)[which]?.().then(() => console.log("done", which));
