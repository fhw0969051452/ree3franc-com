type BannerAsset = { id: string; title: string; kind: string };
type BannerManifest = { media: BannerAsset[]; audio: Omit<BannerAsset, "kind">[] };
type Fetcher = typeof fetch;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Range, Content-Type",
  "Access-Control-Expose-Headers": "Accept-Ranges, Content-Length, Content-Range, Content-Type, ETag, Last-Modified",
  "Cross-Origin-Resource-Policy": "cross-origin",
};

const jsonError = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

export function createBannerMediaProxy(manifest: BannerManifest, fetcher: Fetcher = fetch) {
  const assets = new Map<string, BannerAsset>([
    ...manifest.media.map((asset) => [asset.id, asset] as const),
    ...manifest.audio.map((track) => [track.id, { ...track, kind: "audio" }] as const),
  ]);

  return async (request: Request): Promise<Response> => {
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
    if (request.method !== "GET" && request.method !== "HEAD") {
      return jsonError(405, "method-not-allowed");
    }

    const fileId = new URL(request.url).pathname.split("/").filter(Boolean).at(-1) ?? "";
    const asset = assets.get(fileId);
    if (!asset) return jsonError(404, "asset-not-found");

    const upstreamHeaders = new Headers({ Accept: "*/*" });
    const range = request.headers.get("Range");
    if (range) upstreamHeaders.set("Range", range);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);
    let upstream: Response;
    try {
      upstream = await fetcher(
        `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`,
        { method: request.method, headers: upstreamHeaders, redirect: "follow", signal: controller.signal },
      );
    } catch (error) {
      console.error("Banner media upstream request failed", fileId, error);
      return jsonError(502, "media-stream-unavailable");
    } finally {
      clearTimeout(timeout);
    }

    const contentType = upstream.headers.get("Content-Type")?.split(";")[0].trim() ?? "";
    if (!upstream.ok && upstream.status !== 206 && upstream.status !== 416) {
      return jsonError(502, `upstream-${upstream.status}`);
    }
    const knownKind = asset.kind === "audio" || asset.kind === "image" || asset.kind === "video";
    if (!knownKind) return jsonError(502, "unsupported-asset-kind");
    const expectedType = asset.kind === "audio" ? contentType === "audio/mpeg" :
      asset.kind === "image" ? contentType.startsWith("image/") :
      contentType.startsWith("video/");
    if (upstream.status !== 416 && !expectedType) {
      return jsonError(502, "upstream-unexpected-media-type");
    }

    const headers = new Headers(corsHeaders);
    headers.set("Content-Type", asset.kind === "audio" ? "audio/mpeg" : contentType);
    const extension = asset.kind === "audio" ? "mp3" : asset.kind === "image" ? contentType.split("/")[1] : "mp4";
    headers.set("Content-Disposition", `inline; filename="${asset.title.replace(/[^a-zA-Z0-9 ._-]/g, "_")}.${extension}"`);
    headers.set("Cache-Control", "public, max-age=3600");
    headers.set("X-Content-Type-Options", "nosniff");
    for (const name of ["Accept-Ranges", "Content-Length", "Content-Range", "ETag", "Last-Modified"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }

    return new Response(request.method === "HEAD" ? null : upstream.body, {
      status: upstream.status,
      headers,
    });
  };
}
