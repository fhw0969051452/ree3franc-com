#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { ALL_HOSTS, FEED_FILE } from "./lib/domains.mjs";

const SITE = "https://animeofficiel.com";
const PUBLIC_DIR = resolve(process.cwd(), "public");
const ICON = `${SITE}/central-app-512-v29.png`;
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;");

const marketplaces = (() => {
  const src = readFileSync(resolve(process.cwd(), "src/data/marketplaces.ts"), "utf8");
  const out = [];
  const re = /\{ id: "([^"]+)", label: "([^"]+)", kind: "(physical|digital)"[^}]*?domain: "([^"]+)", tagline: "([^"]+)" \}/g;
  let m;
  while ((m = re.exec(src))) out.push({ id: m[1], label: m[2], kind: m[3], domain: m[4], tagline: m[5] });
  return out;
})();

const shopItems = (list) => list.map((m) => ({
  id: `magasin-${m.id}`,
  title: `${m.label} — ${m.kind === "digital" ? "contenu numérique" : "produits"} sur Central 20158`,
  link: `${SITE}/magasin#${m.id}`,
  summary: `${m.tagline}. Vitrine ${m.label} (${m.domain}) accessible depuis la boutique Central 20158.`,
}));
const page = (id, title, path, summary) => ({ id, title, link: `${SITE}${path}`, summary });

export const RUBRIC_FEEDS = [
  { file: "rss-magasin.xml", title: "Magasin Central 20158", path: "/magasin", description: "Boutique Central 20158 et toutes les vitrines marketplaces partenaires.",
    items: [page("magasin", "Boutique Central 20158 — vitrine principale", "/magasin", "La vitrine marchande de Central 20158 : produits, bannières et marketplaces affiliées."), ...shopItems(marketplaces)] },
  { file: "rss-magasin-produits.xml", title: "Magasin — marketplaces produits", path: "/magasin", description: "Vitrines de produits physiques partenaires.", items: shopItems(marketplaces.filter((m) => m.kind === "physical")) },
  { file: "rss-magasin-numerique.xml", title: "Magasin — jeux, logiciels et contenu numérique", path: "/magasin", description: "Vitrines de jeux, logiciels et cartes cadeaux partenaires.", items: shopItems(marketplaces.filter((m) => m.kind === "digital")) },
  { file: "rss-moments.xml", title: "Moments Anime", path: "/moments", description: "Moments anime et vidéos de Central 20158.", items: [page("moments", "Moments Anime", "/moments", "Les meilleurs moments anime en vidéo.")] },
  { file: "rss-monde.xml", title: "Monde — Central 20158", path: "/monde", description: "Le monde de Central 20158.", items: [page("monde", "Monde", "/monde", "Univers, actualités et découvertes du monde Central 20158.")] },
  { file: "rss-partenaires.xml", title: "Partenaires et services", path: "/partenaires", description: "Partenaires, services et marques de Central 20158.",
    items: [page("partenaires", "Partenaires et services", "/partenaires", "Partenaires, marques et services associés à Central 20158."), page("partenaires-unity", "Unity — outil de création pour tous", "/nous-ecrire", "Central 20158 remercie Unity de proposer un outil de création et de développement accessible au public."), page("partenaires-unreal", "Unreal Engine — outil de création pour tous", "/nous-ecrire", "Central 20158 remercie Unreal Engine de proposer un outil de création et de développement accessible au public.")] },
  { file: "rss-contact.xml", title: "Nous écrire — Central 20158", path: "/nous-ecrire", description: "Contact, adhésion et partenariats.", items: [page("contact", "Nous écrire", "/nous-ecrire", "Visiteur, membre ou partenaire : contactez Central 20158. Les marques peuvent proposer une mise en avant."), page("contact-jeux-films", "Prochainement : jeux et films", "/nous-ecrire", "Central 20158 prépare de prochaines éditions de jeux et de films.")] },
  { file: "rss-centralc20158.xml", title: "Centralc20158", path: "/studio-ia", description: "Studio et créations Centralc20158.", items: [page("studio", "Centralc20158", "/studio-ia", "Créations et outils du studio Central 20158.")] },
  { file: "rss-videos-courtes.xml", title: "Bandes-annonces et vidéos courtes", path: "/selection", description: "Bandes-annonces, trailers et formats courts indexables en recherche vidéo.", items: [] },
];

const rss = (f, now) => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${esc(f.title)}</title>
    <link>${SITE}${f.path}</link>
    <description>${esc(f.description)}</description>
    <language>fr</language>
    <lastBuildDate>${now}</lastBuildDate>
    <ttl>720</ttl>
    <atom:link href="${SITE}/${f.file}" rel="self" type="application/rss+xml" />
    <image><url>${ICON}</url><title>${esc(f.title)}</title><link>${SITE}${f.path}</link></image>
${f.items.map((i) => `    <item>
      <title>${esc(i.title)}</title>
      <link>${esc(i.link)}</link>
      <guid isPermaLink="false">${esc(i.id)}</guid>
      <pubDate>${now}</pubDate>
      <description>${esc(i.summary)}</description>
      <media:thumbnail url="${ICON}" />
    </item>`).join("\n")}
  </channel>
</rss>
`;

export function writeRubricFeeds(extra = [], shortVideos = []) {
  const now = new Date().toUTCString();
  const feeds = RUBRIC_FEEDS.map((f) => (f.file === "rss-videos-courtes.xml" ? { ...f, items: shortVideos } : f));
  for (const f of feeds) writeFileSync(resolve(PUBLIC_DIR, f.file), rss(f, now));
  const all = [
    { file: "rss.xml", title: "Actus" },
    { file: "rss-selection.xml", title: "Sélection anime" },
    { file: "rss-cinema.xml", title: "Cinéma anime" },
    { file: "rss-prochainement.xml", title: "Prochaines sorties" },
    ...feeds,
    ...extra,
  ].filter((f) => existsSync(resolve(PUBLIC_DIR, f.file)));
  writeFileSync(resolve(PUBLIC_DIR, "feeds.opml"), `<?xml version="1.0" encoding="UTF-8"?>\n<opml version="2.0"><head><title>Flux Central 20158</title></head><body>\n${all.map((f) => `  <outline type="rss" text="${esc(f.title)}" title="${esc(f.title)}" xmlUrl="${SITE}/${f.file}" htmlUrl="${SITE}/" />`).join("\n")}\n</body></opml>\n`);
  writeFileSync(resolve(PUBLIC_DIR, "feeds.html"), `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Flux RSS — Central 20158</title><link rel="canonical" href="${SITE}/feeds.html">\n<meta name="google-adsense-account" content="ca-pub-6377816269623272"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6377816269623272" crossorigin="anonymous"></script>\n${all.map((f) => `<link rel="alternate" type="application/rss+xml" title="${esc(f.title)}" href="${SITE}/${f.file}">`).join("\n")}\n</head><body style="font-family:system-ui;max-width:640px;margin:2rem auto;padding:0 1rem"><h1>Flux RSS de Central 20158</h1><ul>\n${all.map((f) => `<li><a href="/${f.file}">${esc(f.title)}</a></li>`).join("\n")}\n</ul><p><a href="/feeds.opml">Tout importer (OPML)</a> · <a href="/">Accueil</a></p></body></html>\n`);
  console.log(`[feeds] ${feeds.length} flux de rubriques + feeds.opml + feeds.html`);
  return all.map((f) => f.file);
}

export function mirrorFeedsPerDomain() {
  const files = readdirSync(PUBLIC_DIR).filter((f) => FEED_FILE.test(f));
  let n = 0;
  for (const host of ALL_HOSTS) {
    const dir = resolve(PUBLIC_DIR, "feeds", host);
    mkdirSync(dir, { recursive: true });
    for (const f of files) {
      const mirrored = readFileSync(resolve(PUBLIC_DIR, f), "utf8")
        .split(SITE).join(`https://${host}`)
        .replace(/(<atom:link href="https:\/\/[^/"]+\/)(rss|atom)/g, `$1feeds/${host}/$2`);
      writeFileSync(resolve(dir, f), mirrored);
      n++;
    }
  }
  console.log(`[feeds] ${n} flux par domaine (${ALL_HOSTS.length} domaines) dans public/feeds/`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  writeRubricFeeds();
  mirrorFeedsPerDomain();
}
