// One-off / occasional refresh of the large repertoire catalogue cache
// (scripts/data/repertoire-<source>.json). Pages are generated offline from this cache.
// Usage: bunx tsx scripts/fetch-repertoire-data.ts anime|series|films
import { writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

type Item = { title: string; year?: string; summary?: string; image: string; genre: string; trailer?: string; kind: string };
const DIR = resolve("scripts/data"); mkdirSync(DIR, { recursive: true });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const strip = (s: string | null = "") => (s ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 300);
const save = (name: string, items: Item[]) => writeFileSync(resolve(DIR, `repertoire-${name}.json`), JSON.stringify(items.slice(0, 15000).map((i) => ({ ...i, summary: i.summary?.slice(0, 140) }))));

async function anime() {
  const out: Item[] = []; const seen = new Set<number>();
  const q = `query($p:Int){Page(page:$p,perPage:50){pageInfo{hasNextPage} media(sort:POPULARITY_DESC,type:ANIME,isAdult:false){id title{english romaji} description(asHtml:false) coverImage{large} seasonYear format genres trailer{id site}}}}`;
  for (let p = 1; p <= 420; p++) {
    let j: any;
    for (let t = 0; t < 5; t++) {
      const r = await fetch("https://graphql.anilist.co", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ query: q, variables: { p } }) });
      if (r.status === 429) { await sleep(65000); continue; }
      j = await r.json(); break;
    }
    const media = j?.data?.Page?.media ?? [];
    for (const m of media) {
      if (seen.has(m.id) || !m.coverImage?.large) continue; seen.add(m.id);
      out.push({ title: m.title.english || m.title.romaji, year: m.seasonYear ? String(m.seasonYear) : undefined, summary: strip(m.description), image: m.coverImage.large, genre: m.genres?.[0] || "Anime", trailer: m.trailer?.site === "youtube" ? `https://www.youtube.com/watch?v=${m.trailer.id}` : undefined, kind: m.format === "MOVIE" ? "film-anime" : "serie-anime" });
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
      out.push({ title: s.name, year: s.premiered?.slice(0, 4), summary: strip(s.summary), image: s.image.medium, genre: s.genres?.[0] || s.type || "Série", trailer: s.officialSite || undefined, kind: "serie" });
    }
    if (p % 20 === 0) { save("series", out); console.log("series page", p, out.length); }
    await sleep(600);
  }
  save("series", out);
}

async function films() {
  const f = resolve(DIR, "repertoire-films.json");
  const out: Item[] = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : [];
  const seen = new Set(out.map((x) => x.title.toLowerCase()));
  const words = ["action","comedy","drama","thriller","horror","science fiction","romance","adventure","family","documentary","crime","fantasy","war","western","musical","mystery","history","sport","love","night","man","woman","city","day","life","dead","last","king","star","world","dark","black","blue","red","house","girl","boy","war of","return","story","secret","game","lost","time","dream","fire","blood","money","road","home","kill","heart","ghost","death","power","space","hero","legend","rise","fall","murder","island","ocean","christmas","summer","winter","school","police","agent","spy","zombie","vampire","monster","alien","robot","dragon","princess","prince","queen","mission","escape","revenge","friends","family","brother","sister","father","mother","paris","new york","london","america","france","angel","devil","evil","holy","wild","big","little","good","bad","great","perfect","first","final","beyond","inside","under","after","before","the","a","le","la","les","un","mon"];
  const countries = ["us", "fr", "gb", "ca"];
  for (const c of countries) for (const w of words) {
    try {
      const r = await fetch(`https://itunes.apple.com/search?media=movie&entity=movie&limit=200&country=${c}&term=${encodeURIComponent(w)}`);
      const j = await r.json();
      for (const m of j.results ?? []) {
        const k = m.trackName?.toLowerCase(); if (!k || seen.has(k) || !m.artworkUrl100) continue; seen.add(k);
        out.push({ title: m.trackName, year: m.releaseDate?.slice(0, 4), summary: strip(m.longDescription || m.shortDescription), image: m.artworkUrl100.replace("100x100", "300x450"), genre: m.primaryGenreName || "Cinéma", trailer: m.previewUrl, kind: "film" });
      }
    } catch {}
    await sleep(3200);
    if (out.length % 50 < 5) save("films", out);
  }
  save("films", out); console.log("films", out.length);
}

const which = process.argv[2];
({ anime, series, films } as Record<string, () => Promise<void>>)[which]?.().then(() => console.log("done", which));
