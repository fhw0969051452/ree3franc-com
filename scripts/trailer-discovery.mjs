import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { escapeHtml as esc, SITE } from "./news-pages.mjs";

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
      uploadDate: Number.isFinite(Date.parse(video.uploadDate)) ? video.uploadDate : null,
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
            const record = videoRecord(video, path);
            if (record) { records.push(record); break; }
          } catch { /* Ignore invalid metadata rather than advertise an unplayable video. */ }
        }
      }
    }
  };
  visit(root, "/trailer");
  if (!records.length) return { videos: 0 };
  const urls = records.map((v) => `<url><loc>${SITE}${esc(v.path)}</loc><video:video><video:thumbnail_loc>${esc(v.thumbnail)}</video:thumbnail_loc><video:title>${esc(v.name)}</video:title><video:description>${esc(v.description)}</video:description><video:player_loc>${esc(v.embed)}</video:player_loc>${v.uploadDate ? `<video:publication_date>${esc(v.uploadDate)}</video:publication_date>` : ""}</video:video></url>`);
  writeFileSync(resolve(publicDir, "sitemap-videos.xml"), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">${urls.join("\n")}</urlset>\n`);
  const rss = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>Bandes-annonces du Répertoire · Central 20158</title><link>${SITE}/repertoire.html</link><description>Bandes-annonces de films, séries et anime avec leur lecteur et leur véritable aperçu vidéo.</description>${records.map((v) => `<item><title>${esc(v.name)}</title><link>${SITE}${esc(v.path)}</link><guid isPermaLink="true">${SITE}${esc(v.path)}</guid><description>${esc(v.description)}</description><media:group><media:title>${esc(v.name)}</media:title><media:description>${esc(v.description)}</media:description><media:thumbnail url="${esc(v.thumbnail)}"/><media:player url="${esc(v.embed)}"/></media:group></item>`).join("\n")}</channel></rss>\n`;
  writeFileSync(resolve(publicDir, "rss-videos-courtes.xml"), rss);
  console.log(`[video-discovery] ${records.length} vraies pages de lecture dans le sitemap vidéo et le flux mRSS ; aucun format court inventé`);
  return { videos: records.length };
}