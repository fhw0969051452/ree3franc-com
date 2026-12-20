import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { escapeHtml as esc, SITE } from "./news-pages.mjs";
import { writeFileAtomically } from "./lib/writeFileAtomically.mjs";

const UPLOAD_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const decodeHtml = (value) => value
  .replace(/&amp;/g, "&")
  .replace(/&quot;/g, '"')
  .replace(/&#39;|&#x27;/g, "'")
  .replace(/&lt;/g, "<")
  .replace(/&gt;/g, ">");

function metaContent(html, key) {
  for (const match of html.matchAll(/<meta\b([^>]*)>/gi)) {
    const attributes = match[1];
    const name = attributes.match(/\b(?:name|property)="([^"]+)"/i)?.[1];
    const content = attributes.match(/\bcontent="([^"]*)"/i)?.[1];
    if (name === key && content !== undefined) return decodeHtml(content);
  }
  return "";
}

export function videoMetadataFromHtml(html) {
  return {
    name: metaContent(html, "og:title"),
    description: metaContent(html, "og:description"),
    thumbnailUrl: metaContent(html, "og:image"),
    embedUrl: metaContent(html, "og:video:secure_url") || metaContent(html, "og:video"),
  };
}

export function videoRecord(video, path) {
  if (!video?.name || !video.description || !path.startsWith("/trailer/") || !path.endsWith(".html")) return null;
  try {
    const embed = new URL(video.embedUrl);
    const id = embed.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{11})$/)?.[1];
    if (embed.protocol !== "https:" || !["www.youtube.com", "www.youtube-nocookie.com"].includes(embed.hostname) || !id) return null;
    const image = Array.isArray(video.thumbnailUrl) ? video.thumbnailUrl[0] : video.thumbnailUrl;
    const thumbnail = new URL(image);
    if (!["https:", "http:"].includes(thumbnail.protocol)) return null;
    return { path, name: video.name, description: video.description, thumbnail: thumbnail.href, embed: embed.href,
      uploadDate: UPLOAD_DATE.test(video.uploadDate || "") && Number.isFinite(Date.parse(video.uploadDate)) ? video.uploadDate : null,
      duration: /^PT(?:\d+H)?(?:\d+M)?(?:\d+(?:\.\d+)?S)?$/.test(video.duration || "") ? video.duration : null };
  } catch { return null; }
}

// Read only the offline pages actually served by the site, never a runtime service.
export function writeTrailerDiscovery(publicDir) {
  const root = resolve(publicDir, "trailer");
  if (!existsSync(root)) return { videos: 0 };
  const records = [];
  const visit = (dir, relative) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = `${relative}/${entry.name}`;
      if (entry.isDirectory()) visit(resolve(dir, entry.name), path);
      else if (entry.name.endsWith(".html")) {
        const html = readFileSync(resolve(dir, entry.name), "utf8");
        for (const match of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
          try {
            const data = JSON.parse(match[1]);
            const nodes = Array.isArray(data) ? data : data["@graph"] || [data];
            const video = nodes.find((node) => node["@type"] === "VideoObject");
            const record = videoRecord(video, path) || videoRecord(videoMetadataFromHtml(html), path);
            if (record) { records.push(record); break; }
          } catch { /* Ignore invalid metadata rather than advertise an unplayable video. */ }
        }
      }
    }
  };
  visit(root, "/trailer");
  if (!records.length) return { videos: 0 };
  const urls = records.map((v) => `<url><loc>${SITE}${esc(v.path)}</loc><video:video><video:thumbnail_loc>${esc(v.thumbnail)}</video:thumbnail_loc><video:title>${esc(v.name)}</video:title><video:description>${esc(v.description)}</video:description><video:player_loc>${esc(v.embed)}</video:player_loc>${v.uploadDate ? `<video:publication_date>${esc(v.uploadDate)}</video:publication_date>` : ""}</video:video></url>`);
  writeFileAtomically(resolve(publicDir, "sitemap-videos.xml"), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">${urls.join("\n")}</urlset>\n`);
  const rss = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>Films, séries et anime | GTGWHTE</title><link>${SITE}/repertoire</link><description>Films, séries et anime avec leur lecteur et leur véritable aperçu vidéo.</description>${records.map((v) => `<item><title>${esc(v.name)}</title><link>${SITE}${esc(v.path)}</link><guid isPermaLink="true">${SITE}${esc(v.path)}</guid><description>${esc(v.description)}</description><media:group><media:title>${esc(v.name)}</media:title><media:description>${esc(v.description)}</media:description><media:thumbnail url="${esc(v.thumbnail)}"/><media:player url="${esc(v.embed)}"/></media:group></item>`).join("\n")}</channel></rss>\n`;
  writeFileAtomically(resolve(publicDir, "rss-videos-courtes.xml"), rss);
  console.log(`[video-discovery] ${records.length} vraies pages de lecture dans le sitemap vidéo et le flux mRSS ; aucun format court inventé`);
  return { videos: records.length };
}