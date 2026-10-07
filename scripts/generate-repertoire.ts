// Builds the crawlable, JavaScript-free directory (public/repertoire*.html) from the
// cached catalogue (scripts/data/repertoire-*.json, refreshed by fetch-repertoire-data.ts).
// Rubrics stacked in order → categories → A-Z cards (poster + title + trailer), paginated.
import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const BASE = "https://ree-3.com";
const PUB = resolve("public");
const PER_PAGE = 400;
const VERIFY = ["nRA_Yjav-lJh3q9ecwEhKlnszV76VzD1mlrFUX8fXak"];

type Item = { title: string; year?: string; summary?: string; image: string; genre: string; trailer?: string; kind: string };
type Rubric = { slug: string; name: string; intro: string; items: Item[]; schema: string };

const esc = (s: unknown) => String(s ?? "").replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" }[c]!));
const clip = (s = "", n = 180) => (s.length > n ? s.slice(0, n).trim() + "…" : s);
const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "autres";
const load = (n: string): Item[] => { const dir = resolve("scripts/data"); if (!existsSync(dir)) return []; return readdirSync(dir).filter((f) => new RegExp(`^repertoire-${n}(-\\d+)?\\.json$`).test(f)).flatMap((f) => JSON.parse(readFileSync(resolve(dir, f), "utf8"))); };
const dedupe = (l: Item[]) => { const s = new Set<string>(); return l.filter((i) => { const k = `${i.title}|${i.year}`.toLowerCase(); if (!i.title || s.has(k)) return false; s.add(k); return true; }); };
const pageUrl = (r: string, n: number) => `/repertoire-${r}${n > 1 ? `-${n}` : ""}.html`;

const GENRE_FR: Record<string, string> = { Action: "Action", Adventure: "Aventure", Comedy: "Comédie", Drama: "Drame", Fantasy: "Fantastique", Horror: "Horreur", Mystery: "Mystère", Romance: "Romance", "Sci-Fi": "Science-fiction", "Science-Fiction": "Science-fiction", "Slice of Life": "Tranche de vie", Sports: "Sport", Supernatural: "Surnaturel", Thriller: "Thriller", Crime: "Policier", Family: "Famille", Documentary: "Documentaire", History: "Histoire", Music: "Musique", Musical: "Comédie musicale", War: "Guerre", Western: "Western", Children: "Jeunesse", Kids: "Jeunesse", "Kids & Family": "Famille", Ecchi: "Ecchi", Mecha: "Mecha", "Mahou Shoujo": "Magical girl", Psychological: "Psychologique", Legal: "Judiciaire", Medical: "Médical", Espionage: "Espionnage", Food: "Cuisine", Travel: "Voyage", Nature: "Nature", Scripted: "Fiction", Reality: "Téléréalité", "Talk Show": "Talk-show", "Game Show": "Jeu télévisé", News: "Information", Variety: "Divertissement", Sport: "Sport" };
const fr = (g: string) => GENRE_FR[g] ?? g;

function card(i: Item, r: Rubric) {
  const label = r.slug.includes("film") ? "film" : "série";
  const alt = `${i.title}${i.year ? ` (${i.year})` : ""} — affiche ${label}${i.trailer ? " et bande-annonce" : ""}`;
  return `<li><img src="${esc(i.image)}" alt="${esc(alt)}" loading="lazy" decoding="async" width="180" height="270"><h4>${esc(i.title)}</h4><p class="y">${i.year ? esc(i.year) + " · " : ""}${esc(fr(i.genre))}</p>${i.summary ? `<p>${esc(clip(i.summary))}</p>` : ""}${i.trailer ? `<a href="${esc(i.trailer)}" rel="nofollow noopener" target="_blank">▶ Bande-annonce ${esc(i.title)}</a>` : ""}</li>`;
}

function shell(title: string, desc: string, path: string, body: string, ld: object[], extraHead = "") {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${BASE}${path}">
${VERIFY.map((v) => `<meta name="google-site-verification" content="${v}">`).join("")}
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${BASE}${path}"><meta property="og:type" content="website"><meta property="og:site_name" content="Central 20158"><meta name="twitter:card" content="summary_large_image">${extraHead}
<link rel="icon" href="/central-app-32-v26.png">
<style>body{margin:0;background:#06100c;color:#e8fff6;font:16px/1.5 system-ui,sans-serif}header,main,footer{max-width:1240px;margin:auto;padding:16px}a{color:#00ff9d}h1{font-size:2rem;margin:.4em 0}h2{border-bottom:2px solid #10b981;padding-bottom:6px;margin-top:40px}h3{color:#22d3ee;margin-top:28px}main ul.g{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:14px}ul.g li{background:#0c1d16;border-radius:10px;padding:8px;font-size:.82rem}ul.g img{width:100%;height:auto;aspect-ratio:2/3;object-fit:cover;border-radius:6px;background:#122}ul.g h4{margin:6px 0 2px;font-size:.95rem;color:#fff}.y{color:#9fe;margin:0}nav a{margin-right:14px;display:inline-block}.pg a,.pg b{margin:0 4px}.toc a{white-space:nowrap}</style>
${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, "\\u003c")}</script>`).join("")}
</head><body><header><nav aria-label="Rubriques"><a href="/">Central 20158</a><a href="/repertoire.html">Répertoire</a>${RUBRICS.map((r) => `<a href="${pageUrl(r.slug, 1)}">${esc(r.name)}</a>`).join("")}<a href="/selection">Sélection</a><a href="/actus">Actus</a><a href="/magasin">Magasin</a></nav></header><main>${body}</main><footer><p>© Central 20158 — <a href="/">Ouvrir le site</a> · <a href="/repertoire.html">Plan du répertoire</a></p></footer></body></html>`;
}

let RUBRICS: Rubric[] = [];

function main() {
  const anime = load("anime");
  RUBRICS = [
    { slug: "films", name: "Films", schema: "Movie", intro: "Films du Cinéma Central 20158 : affiches, résumés et bandes-annonces classés par catégorie.", items: load("films") },
    { slug: "series", name: "Séries TV", schema: "TVSeries", intro: "Séries TV suivies sur Central 20158, classées par genre avec affiche, année et résumé.", items: [...load("series-trailers"), ...load("series")] },
    { slug: "series-anime", name: "Séries anime et manga", schema: "TVSeries", intro: "Séries anime adaptées de manga avec bandes-annonces, classées par genre.", items: anime.filter((a) => a.kind !== "film-anime") },
    { slug: "films-anime", name: "Films anime", schema: "Movie", intro: "Films d'animation japonaise avec affiches et bandes-annonces, classés par genre.", items: anime.filter((a) => a.kind === "film-anime") },
  ].map((r) => ({ ...r, items: dedupe(r.items) })).filter((r) => r.items.length);
  if (!RUBRICS.length) { console.warn("[repertoire] empty cache, keeping existing files"); return; }

  for (const f of readdirSync(PUB)) if (/^repertoire.*\.html$/.test(f)) rmSync(resolve(PUB, f));
  const sitemapUrls: string[] = []; const perRubric: Record<string, string[]> = {};
  const total = RUBRICS.reduce((n, r) => n + r.items.length, 0);
  const trailers = RUBRICS.reduce((n, r) => n + r.items.filter((i) => i.trailer).length, 0);

  for (const r of RUBRICS) {
    // order: category (A-Z), then title (A-Z) — sections stacked
    const sorted = [...r.items].sort((a, b) => fr(a.genre).localeCompare(fr(b.genre), "fr") || a.title.localeCompare(b.title, "fr"));
    const pages = Math.ceil(sorted.length / PER_PAGE);
    const cats = new Map<string, number>(); // category → first page
    sorted.forEach((i, n) => { const g = fr(i.genre); if (!cats.has(g)) cats.set(g, Math.floor(n / PER_PAGE) + 1); });
    const toc = `<p class="toc">Catégories : ${[...cats].map(([g, p]) => `<a href="${pageUrl(r.slug, p)}#${slug(g)}">${esc(g)}</a>`).join(" · ")}</p>`;
    for (let p = 1; p <= pages; p++) {
      const chunk = sorted.slice((p - 1) * PER_PAGE, p * PER_PAGE);
      const groups: [string, Item[]][] = [];
      for (const i of chunk) { const g = fr(i.genre); const last = groups[groups.length - 1]; if (last?.[0] === g) last[1].push(i); else groups.push([g, [i]]); }
      const pg = `<p class="pg">Pages : ${Array.from({ length: pages }, (_, k) => k + 1 === p ? `<b>${k + 1}</b>` : `<a href="${pageUrl(r.slug, k + 1)}">${k + 1}</a>`).join("")}</p>`;
      const range = groups[0][0] === groups[groups.length - 1][0] ? groups[0][0] : `${groups[0][0]} – ${groups[groups.length - 1][0]}`;
      const path = pageUrl(r.slug, p);
      const body = `<h1>${esc(r.name)}${p > 1 ? ` — page ${p}` : ""} sur Central 20158</h1><p>${esc(r.intro)} ${r.items.length} titres au total. Cette page : ${esc(range)}.</p>${toc}${pg}` +
        groups.map(([g, l]) => `<section><h2 id="${slug(g)}">${esc(r.name)} · ${esc(g)}</h2><ul class="g">${l.map((i) => card(i, r)).join("")}</ul></section>`).join("") + pg;
      const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: `${r.name} ${range}`, url: `${BASE}${path}`, isPartOf: { "@type": "WebSite", name: "Central 20158", url: BASE },
        breadcrumb: { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Central 20158", item: BASE + "/" }, { "@type": "ListItem", position: 2, name: "Répertoire", item: `${BASE}/repertoire.html` }, { "@type": "ListItem", position: 3, name: r.name, item: `${BASE}${pageUrl(r.slug, 1)}` }] },
        mainEntity: { "@type": "ItemList", numberOfItems: chunk.length, itemListElement: chunk.map((i, n) => ({ "@type": "ListItem", position: (p - 1) * PER_PAGE + n + 1, item: { "@type": r.schema, name: i.title, image: i.image, genre: fr(i.genre), ...(i.year ? { dateCreated: i.year } : {}), ...(i.trailer && /youtube|apple/.test(i.trailer) ? { trailer: { "@type": "VideoObject", name: `${i.title} — bande-annonce`, description: clip(i.summary || `Bande-annonce de ${i.title}`, 140), thumbnailUrl: i.image, contentUrl: i.trailer, uploadDate: `${i.year || "2024"}-01-01` } } : {}) } })) } };
      const head = (p > 1 ? `<link rel="prev" href="${BASE}${pageUrl(r.slug, p - 1)}">` : "") + (p < pages ? `<link rel="next" href="${BASE}${pageUrl(r.slug, p + 1)}">` : "");
      writeFileSync(resolve(PUB, path.slice(1)), shell(`${r.name} ${range}${p > 1 ? ` (page ${p})` : ""} : affiches et bandes-annonces | Central 20158`, `${r.name} ${range} : ${chunk.length} titres avec affiche, résumé et bande-annonce sur Central 20158.`, path, body, [ld], head));
      (perRubric[r.slug] ??= []).push(`<url><loc>${BASE}${path}</loc>${chunk.slice(0, 400).map((i) => `<image:image><image:loc>${esc(i.image)}</image:loc><image:title>${esc(i.title)}</image:title></image:image>`).join("")}</url>`);
    }
  }

  const idx = `<h1>Répertoire Central 20158 : films, séries, anime et bandes-annonces</h1><p>${total.toLocaleString("fr-FR")} titres, dont ${trailers.toLocaleString("fr-FR")} avec bande-annonce, classés par rubrique puis par catégorie. Chaque fiche : affiche, nom, année, genre, résumé et bande-annonce.</p><ol>${RUBRICS.map((r) => `<li><a href="${pageUrl(r.slug, 1)}">${esc(r.name)}</a> — ${r.items.length.toLocaleString("fr-FR")} titres</li>`).join("")}</ol>` +
    RUBRICS.map((r) => { const sorted = [...r.items].filter((i) => i.trailer).slice(0, 12); return `<section><h2><a href="${pageUrl(r.slug, 1)}">${esc(r.name)}</a></h2><ul class="g">${sorted.map((i) => card(i, r)).join("")}</ul><p><a href="${pageUrl(r.slug, 1)}">Voir tous les ${esc(r.name.toLowerCase())} →</a></p></section>`; }).join("");
  writeFileSync(resolve(PUB, "repertoire.html"), shell("Répertoire films, séries, anime et bandes-annonces | Central 20158", `${total.toLocaleString("fr-FR")} films, séries et anime avec affiches et bandes-annonces, classés par rubrique et catégorie sur Central 20158.`, "/repertoire.html", idx,
    [{ "@context": "https://schema.org", "@type": "CollectionPage", name: "Répertoire Central 20158", url: `${BASE}/repertoire.html`, hasPart: RUBRICS.map((r) => ({ "@type": "CollectionPage", name: r.name, url: `${BASE}${pageUrl(r.slug, 1)}` })) }]));
  for (const f of readdirSync(PUB)) if (/^sitemap-repertoire.*\.xml$/.test(f)) rmSync(resolve(PUB, f));
  const head = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">`;
  const files: string[] = [];
  for (const [slugName, urls] of Object.entries(perRubric)) {
    for (let k = 0; k * 20 < urls.length; k++) {
      const name = `sitemap-repertoire-${slugName}-${k + 1}.xml`; files.push(name);
      writeFileSync(resolve(PUB, name), `${head}${urls.slice(k * 20, (k + 1) * 20).join("")}</urlset>`);
      sitemapUrls.push(name);
    }
  }
  writeFileSync(resolve(PUB, "sitemap-repertoire.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${BASE}/sitemap-repertoire-index.xml</loc></sitemap>${files.map((f) => `<sitemap><loc>${BASE}/${f}</loc></sitemap>`).join("")}</sitemapindex>`);
  writeFileSync(resolve(PUB, "sitemap-repertoire-index.xml"), `${head}<url><loc>${BASE}/repertoire.html</loc></url></urlset>`);
  console.log(`[repertoire] ${total} titles (${trailers} trailers), ${sitemapUrls.length + 1} pages`);
}
main();
