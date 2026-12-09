// Daily, AI-free collection of new category articles from the dedicated public RSS/Atom feeds.
// Append-only: existing links are never overwritten or deleted.
import { createClient } from "npm:@supabase/supabase-js@2";
import catalog from "./sources.json" with { type: "json" };

type Source = { name: string; url: string };
type Theme = { id: string; keywords: string[]; sources: Source[] };

const decode = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, "&");
const strip = (s: string) => decode(s).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const tag = (block: string, name: string) => block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"))?.[1] ?? "";

function parse(xml: string) {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>|<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
  return blocks.slice(0, 40).map((b) => {
    const link = strip(tag(b, "link")) || b.match(/<link[^>]*href="([^"]+)"/i)?.[1] || "";
    const raw = tag(b, "content:encoded") || tag(b, "description") || tag(b, "summary") || tag(b, "content");
    const image = b.match(/<media:(?:content|thumbnail)[^>]*url="([^"]+)"/i)?.[1]
      || b.match(/<enclosure[^>]*url="([^"]+\.(?:jpe?g|png|webp)[^"]*)"/i)?.[1]
      || decode(raw).match(/<img[^>]*src="([^"]+)"/i)?.[1] || null;
    const date = strip(tag(b, "pubDate") || tag(b, "published") || tag(b, "updated") || tag(b, "dc:date"));
    return { title: strip(tag(b, "title")), link: decode(link).trim(), description: strip(raw).slice(0, 600), image, date };
  }).filter((a) => a.title && /^https?:\/\//.test(a.link));
}

async function feed(url: string) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { "User-Agent": "Mozilla/5.0 (compatible; GTGWHTE-news/1.0)" } });
    return r.ok ? parse(await r.text()) : [];
  } catch { return []; }
}

Deno.serve(async () => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const rows: { link: string; theme_id: string; article: unknown; published_at: string | null }[] = [];
  for (const theme of (catalog as { themes: Theme[] }).themes) {
    const lists = await Promise.all(theme.sources.map(async (s) => (await feed(s.url)).map((a) => ({ ...a, source: s.name }))));
    for (const a of lists.flat()) {
      const text = `${a.title} ${a.description}`.toLowerCase();
      const keyword = theme.keywords.find((k) => text.includes(k.toLowerCase())) || theme.keywords[0];
      const t = Date.parse(a.date);
      const published_at = Number.isFinite(t) ? new Date(t).toISOString() : null;
      rows.push({ link: a.link, theme_id: theme.id, published_at, article: {
        title: a.title, link: a.link, source_name: a.source, description: a.description, content: a.description,
        content_complete: false, image: a.image, images: a.image ? [a.image] : [], keyword, published_at,
      } });
    }
  }
  const unique = [...new Map(rows.map((r) => [r.link, r])).values()];
  let added = 0;
  for (let i = 0; i < unique.length; i += 200) {
    const { data, error } = await db.from("theme_news_articles").upsert(unique.slice(i, i + 200), { onConflict: "link", ignoreDuplicates: true }).select("link");
    if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    added += data?.length ?? 0;
  }
  return new Response(JSON.stringify({ seen: unique.length, added }), { headers: { "Content-Type": "application/json" } });
});
