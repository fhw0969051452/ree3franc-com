/**
 * Free, AI-free news harvesting run at build time: public RSS feeds plus a bounded
 * read of each new article page for its full paragraphs and images. No paid service.
 */
const FEEDS = [
  { name: "Adala News", url: "https://adala-news.fr/feed/" },
  { name: "Manga-News", url: "https://www.manga-news.com/index.php/feed/news" },
  { name: "Otakia", url: "https://www.otakia.com/feed/" },
  { name: "Animotaku", url: "https://animotaku.fr/feed/" },
];
const UA = { "User-Agent": "Mozilla/5.0 (compatible; Central20158Bot/1.0; +https://gtgwhte.com)" };
const MAX_PAGE_READS = 40;

const decode = (s = "") => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i")); return m ? decode(m[1]).trim() : ""; };
const strip = (html = "") => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const slugify = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
const images = (html = "") => [...new Set([...html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]).filter((u) => /^https:\/\//.test(u) && !/avatar|logo|emoji|gravatar|pixel|\.svg/i.test(u)))].slice(0, 8);

/** Paragraph text of an article page (main <article> when present). */
export function extractArticle(html) {
  const body = html.match(/<article[\s\S]*?<\/article>/i)?.[0] || html.match(/<div[^>]+class="[^"]*(entry-content|post-content|article-content)[^"]*"[\s\S]*?<\/div>\s*<\/div>/i)?.[0] || "";
  const paragraphs = [...body.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => decode(strip(m[1]))).filter((p) => p.length > 40 && !/cookie|newsletter|abonnez/i.test(p));
  return { text: paragraphs.join("\n\n"), images: images(body) };
}

export function parseFeed(xml, sourceName) {
  return [...xml.matchAll(/<(?:item|entry)[\s>][\s\S]*?<\/(?:item|entry)>/gi)].map(([item]) => {
    const title = strip(tag(item, "title"));
    const link = strip(tag(item, "link")) || item.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1] || "";
    const encoded = tag(item, "content:encoded") || tag(item, "content");
    const description = tag(item, "description") || tag(item, "summary");
    const enclosure = item.match(/<(?:enclosure|media:content|media:thumbnail)[^>]+url=["']([^"']+)["']/i)?.[1];
    const pics = [...new Set([enclosure, ...images(encoded), ...images(description)].filter(Boolean))];
    return title && link ? {
      slug: `${slugify(sourceName)}-${slugify(title)}`, title, link, source_name: sourceName,
      description: strip(description).slice(0, 400), content: strip(encoded || description),
      image: pics[0] || null, images: pics, published_at: tag(item, "pubDate") || tag(item, "published") || tag(item, "updated"),
    } : null;
  }).filter(Boolean);
}

export async function fetchFreeNews(known = new Map()) {
  const lists = await Promise.all(FEEDS.map(async (feed) => {
    try {
      const r = await fetch(feed.url, { headers: UA, signal: AbortSignal.timeout(10000) });
      return r.ok ? parseFeed(await r.text(), feed.name) : [];
    } catch { return []; }
  }));
  const items = lists.flat();
  let reads = 0;
  await Promise.all(items.map(async (item) => {
    const old = known.get(item.link);
    if ((old?.content?.length || 0) > 600 || item.content.length > 1200 || reads >= MAX_PAGE_READS) return;
    reads += 1;
    try {
      const r = await fetch(item.link, { headers: UA, signal: AbortSignal.timeout(9000) });
      if (!r.ok) return;
      const { text, images: pics } = extractArticle(await r.text());
      if (text.length > item.content.length) item.content = text;
      item.images = [...new Set([...item.images, ...pics])].slice(0, 8);
      item.image ||= item.images[0] || null;
    } catch { /* garde le résumé du flux */ }
  }));
  console.log(`[feeds] sources gratuites : ${items.length} articles (${reads} pages lues)`);
  return items;
}

/** Completes a bounded number of short archived articles per build from their public page. */
export async function backfillArchived(articles, limit = 30) {
  const targets = articles.filter((a) => a.sourceUrl && (a.content || "").length < 600 && !a.backfilled).slice(0, limit);
  await Promise.all(targets.map(async (a) => {
    a.backfilled = true;
    try {
      const r = await fetch(a.sourceUrl, { headers: UA, signal: AbortSignal.timeout(9000) });
      if (!r.ok) return;
      const { text, images: pics } = extractArticle(await r.text());
      if (text.length > (a.content || "").length) a.content = text;
      a.images = [...new Set([...(a.images || []), ...pics])].slice(0, 8);
    } catch { /* réessai au prochain build */ }
  }));
  return targets.length;
}
