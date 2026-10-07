// Builds a crawlable, JavaScript-free directory (public/repertoire*.html) so search
// engines index every catalogue title: rubrics stacked in order, then categories,
// each card = poster image + title (+ trailer as VideoObject). Non-fatal on network errors.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const BASE = "https://ree-3.com";
const OUT = resolve("public");

type Item = { title: string; year?: number | string; summary?: string; image: string; genre: string; trailer?: string; link: string };
type Rubric = { slug: string; name: string; intro: string; items: Item[] };

const esc = (s: unknown) => String(s ?? "").replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" }[c]!));
const clip = (s = "", n = 220) => (s.length > n ? s.slice(0, n).trim() + "…" : s);
const strip = (s = "") => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

async function json(url: string) {
  const r = await fetch(url, { headers: { Accept: "application/json" } });
  if (!r.ok) throw new Error(`${url} ${r.status}`);
  return r.json();
}

async function films(): Promise<Item[]> {
  const terms = ["action", "comedy", "drama", "thriller", "horror", "science fiction", "romance", "adventure", "family", "documentary", "crime", "fantasy"];
  const seen = new Set<string>(); const out: Item[] = [];
  for (const t of terms) {
    try {
      const j = await json(`https://itunes.apple.com/search?media=movie&entity=movie&limit=60&country=fr&term=${encodeURIComponent(t)}`);
      for (const m of j.results ?? []) {
        const key = m.trackName?.toLowerCase(); if (!key || seen.has(key) || !m.artworkUrl100) continue; seen.add(key);
        out.push({ title: m.trackName, year: m.releaseDate?.slice(0, 4), summary: m.longDescription || m.shortDescription, image: m.artworkUrl100.replace("100x100", "400x600"), genre: m.primaryGenreName || "Cinéma", trailer: m.previewUrl, link: `${BASE}/cinema` });
      }
    } catch (e) { console.warn("[repertoire] films", t, (e as Error).message); }
  }
  if (!out.length) {
    for (const g of ["Action","Comedy","Drama","Thriller","Horror","Sci-Fi","Romance","Adventure","Family","Crime","Fantasy","Animation"]) {
      try {
        const j = await json(`https://v3-cinemeta.strem.io/catalog/movie/top/genre=${g}.json`);
        for (const m of j.metas ?? []) {
          const key = m.name?.toLowerCase(); if (!key || seen.has(key) || !m.poster) continue; seen.add(key);
          const yt = m.trailers?.[0]?.source;
          out.push({ title: m.name, year: m.releaseInfo, summary: m.description, image: m.poster, genre: g, trailer: yt ? `https://www.youtube.com/watch?v=${yt}` : undefined, link: `${BASE}/cinema` });
        }
      } catch (e) { console.warn("[repertoire] cinemeta", g, (e as Error).message); }
    }
  }
  return out;
}

async function series(): Promise<Item[]> {
  const out: Item[] = [];
  for (let p = 0; p < 3; p++) {
    try {
      const j = await json(`https://api.tvmaze.com/shows?page=${p}`);
      for (const s of j) {
        if (!s.image?.medium || s.type === "Animation" || (s.genres || []).includes("Anime")) continue;
        out.push({ title: s.name, year: s.premiered?.slice(0, 4), summary: strip(s.summary), image: s.image.medium, genre: s.genres?.[0] || "Série", link: `${BASE}/cinema` });
      }
    } catch (e) { console.warn("[repertoire] series", (e as Error).message); }
  }
  return out.sort((a, b) => a.title.localeCompare(b.title)).slice(0, 900);
}

function selection(): Item[] {
  const f = resolve("public/catalog-seo.json"); if (!existsSync(f)) return [];
  const d = JSON.parse(readFileSync(f, "utf8")) as any[];
  return d.filter((x) => x.cover).map((x) => ({ title: x.title, year: x.year, summary: x.summary, image: x.cover, genre: x.genres?.[0] || "Sélection", trailer: x.trailerId ? `https://www.youtube.com/watch?v=${String(x.trailerId).trim()}` : undefined, link: x.url || `${BASE}/selection` }));
}

function group(items: Item[]) {
  const m = new Map<string, Item[]>();
  for (const i of items) (m.get(i.genre) ?? m.set(i.genre, []).get(i.genre)!).push(i);
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([g, l]) => [g, l.sort((a, b) => a.title.localeCompare(b.title))] as const);
}

const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function card(i: Item) {
  const alt = `${i.title}${i.year ? ` (${i.year})` : ""} — affiche et bande-annonce`;
  return `<li class="c"><a href="${esc(i.link)}"><img src="${esc(i.image)}" alt="${esc(alt)}" loading="lazy" width="200" height="300"><h4>${esc(i.title)}</h4></a>${i.year ? `<p class="y">${esc(i.year)} · ${esc(i.genre)}</p>` : ""}${i.summary ? `<p>${esc(clip(i.summary))}</p>` : ""}${i.trailer ? `<a class="t" href="${esc(i.trailer)}" rel="nofollow noopener">Bande-annonce</a>` : ""}</li>`;
}

function page(title: string, desc: string, path: string, body: string, ld: object[]) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${BASE}${path}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${BASE}${path}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/central-app-32-v26.png">
<style>body{margin:0;background:#06100c;color:#e8fff6;font:16px/1.5 system-ui,sans-serif}header,main,footer{max-width:1200px;margin:auto;padding:16px}a{color:#00ff9d}h1{font-size:2rem}h2{border-bottom:2px solid #10b981;padding-bottom:6px;margin-top:40px}h3{color:#22d3ee}ul.g{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:16px}.c{background:#0c1d16;border-radius:10px;padding:8px;font-size:.85rem}.c img{width:100%;height:auto;aspect-ratio:2/3;object-fit:cover;border-radius:6px;background:#122}.c h4{margin:6px 0 2px;font-size:.95rem;color:#fff}.y{color:#9fe;margin:0}nav a{margin-right:14px}</style>
${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, "\\u003c")}</script>`).join("")}
</head><body><header><nav><a href="/">Central 20158</a><a href="/repertoire.html">Répertoire</a><a href="/repertoire-films.html">Films</a><a href="/repertoire-series.html">Séries</a><a href="/repertoire-selection.html">Sélection</a><a href="/actualites">Actus</a><a href="/magasin">Magasin</a></nav></header><main>${body}</main><footer><p>© Central 20158 — <a href="/">Retour au site</a></p></footer></body></html>`;
}

function ldFor(r: Rubric, path: string) {
  return {
    "@context": "https://schema.org", "@type": "CollectionPage", name: `${r.name} — Central 20158`, url: `${BASE}${path}`,
    mainEntity: { "@type": "ItemList", numberOfItems: r.items.length, itemListElement: r.items.slice(0, 300).map((i, n) => ({ "@type": "ListItem", position: n + 1, item: { "@type": r.slug === "series" ? "TVSeries" : "Movie", name: i.title, image: i.image, ...(i.year ? { datePublished: String(i.year) } : {}), genre: i.genre, ...(i.trailer ? { trailer: { "@type": "VideoObject", name: `${i.title} — bande-annonce`, thumbnailUrl: i.image, contentUrl: i.trailer, description: clip(i.summary || i.title, 150), uploadDate: `${i.year || 2024}-01-01` } } : {}) } })) },
  };
}

function section(r: Rubric, heading = "h2") {
  const groups = group(r.items);
  const toc = groups.map(([g, l]) => `<a href="/repertoire-${r.slug}.html#${slug(g)}">${esc(g)} (${l.length})</a>`).join(" · ");
  return `<section id="${r.slug}"><${heading}>${esc(r.name)} — ${r.items.length} titres</${heading}><p>${esc(r.intro)}</p><p>${toc}</p>${groups.map(([g, l]) => `<h3 id="${slug(g)}">${esc(g)}</h3><ul class="g">${l.map(card).join("")}</ul>`).join("")}</section>`;
}

async function main() {
  const [f, s] = await Promise.all([films(), series()]);
  const rubrics: Rubric[] = [
    { slug: "films", name: "Films", intro: "Tous les films du Cinéma Central 20158 classés par catégorie : affiches, résumés et bandes-annonces.", items: f },
    { slug: "series", name: "Séries", intro: "Les séries TV suivies sur Central 20158, classées par genre avec affiche et résumé.", items: s },
    { slug: "selection", name: "Sélection", intro: "La Sélection Central 20158 : titres populaires avec bandes-annonces, classés par genre.", items: selection() },
  ].filter((r) => r.items.length);
  if (!rubrics.length) { console.warn("[repertoire] nothing fetched, keeping existing files"); return; }
  mkdirSync(OUT, { recursive: true });
  const total = rubrics.reduce((n, r) => n + r.items.length, 0);
  const idxBody = `<h1>Répertoire Central 20158 : films, séries et bandes-annonces</h1><p>${total} titres classés par rubrique puis par catégorie. Chaque fiche présente l'affiche, le nom, l'année et la bande-annonce quand elle existe.</p><ol>${rubrics.map((r) => `<li><a href="/repertoire-${r.slug}.html">${esc(r.name)}</a> — ${r.items.length} titres, ${group(r.items).length} catégories</li>`).join("")}</ol>` +
    rubrics.map((r) => { const g = group(r.items); return `<section><h2><a href="/repertoire-${r.slug}.html">${esc(r.name)}</a></h2>${g.map(([n, l]) => `<h3><a href="/repertoire-${r.slug}.html#${slug(n)}">${esc(n)}</a></h3><ul class="g">${l.slice(0, 6).map(card).join("")}</ul>`).join("")}</section>`; }).join("");
  writeFileSync(resolve(OUT, "repertoire.html"), page("Répertoire films, séries et bandes-annonces | Central 20158", `${total} films, séries et bandes-annonces classés par rubrique et catégorie sur Central 20158.`, "/repertoire.html", idxBody, [{ "@context": "https://schema.org", "@type": "CollectionPage", name: "Répertoire Central 20158", url: `${BASE}/repertoire.html`, hasPart: rubrics.map((r) => ({ "@type": "CollectionPage", name: r.name, url: `${BASE}/repertoire-${r.slug}.html` })) }]));
  for (const r of rubrics) {
        const path = `/repertoire-${r.slug}.html`;
    writeFileSync(resolve(OUT, `repertoire-${r.slug}.html`), page(`${r.name} : ${r.items.length} titres et bandes-annonces | Central 20158`, `${r.intro} ${r.items.length} titres.`, path, `<h1>${esc(r.name)} sur Central 20158</h1>` + section(r, "h2"), [ldFor(r, path)]));
  }
  // image sitemap: each poster = one indexable image tied to its title
  const urls = rubrics.map((r) => `<url><loc>${BASE}/repertoire-${r.slug}.html</loc>${r.items.slice(0, 1000).map((i) => `<image:image><image:loc>${esc(i.image)}</image:loc><image:title>${esc(i.title)}</image:title></image:image>`).join("")}</url>`).join("");
  writeFileSync(resolve("public/sitemap-repertoire.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"><url><loc>${BASE}/repertoire.html</loc></url>${urls}</urlset>`);
  console.log(`[repertoire] ${total} titles in ${rubrics.length} rubrics`);
}
main().catch((e) => console.warn("[repertoire] failed:", e.message));
