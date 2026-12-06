export type ChannelPost = { id: string; text: string; published: string | null; images: string[]; likes: string | null };

const textOf = (v: any): string => v?.simpleText ?? (Array.isArray(v?.runs) ? v.runs.map((r: any) => r.text ?? '').join('') : '');
const best = (thumbs: any): string | null => Array.isArray(thumbs?.thumbnails) && thumbs.thumbnails.length ? String(thumbs.thumbnails[thumbs.thumbnails.length - 1].url).replace(/^\/\//, 'https://') : null;

/** Reads the public Posts tab once per daily import; YouTube's Data API has no endpoint for community posts. */
export function parseChannelPosts(html: string, limit = 12): ChannelPost[] {
  const match = /var ytInitialData = (\{.*?\});<\/script>/s.exec(html) ?? /window\["ytInitialData"\] = (\{.*?\});/s.exec(html);
  if (!match) return [];
  let data: unknown; try { data = JSON.parse(match[1]); } catch { return []; }
  const posts: ChannelPost[] = []; const seen = new Set<string>();
  const walk = (node: any) => {
    if (!node || typeof node !== 'object' || posts.length >= limit) return;
    const post = node.backstagePostRenderer ?? node.postRenderer;
    if (post?.postId && !seen.has(post.postId)) {
      seen.add(post.postId);
      const att = post.backstageAttachment ?? {};
      const images = [best(att.backstageImageRenderer?.image), ...(att.postMultiImageRenderer?.images ?? []).map((i: any) => best(i.backstageImageRenderer?.image)), best(att.videoRenderer?.thumbnail)].filter((u): u is string => !!u && u.startsWith('https://'));
      posts.push({ id: post.postId, text: textOf(post.contentText), published: textOf(post.publishedTimeText) || null, images, likes: textOf(post.voteCount) || null });
      return;
    }
    for (const v of Array.isArray(node) ? node : Object.values(node)) walk(v);
  };
  walk(data);
  return posts;
}

export async function fetchChannelPosts(channelId: string): Promise<ChannelPost[]> {
  const res = await fetch(`https://www.youtube.com/channel/${channelId}/posts?hl=fr`, { headers: { 'Accept-Language': 'fr-FR,fr;q=0.9', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36', Cookie: 'CONSENT=YES+1; SOCS=CAI' }, signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`posts ${res.status}`);
  return parseChannelPosts(await res.text());
}
