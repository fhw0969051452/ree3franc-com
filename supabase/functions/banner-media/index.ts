import bannerMedia from "../_shared/bannerMedia.json" with { type: "json" };

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Range, Content-Type",
  "Access-Control-Expose-Headers": "Accept-Ranges, Content-Length, Content-Range, Content-Type, ETag",
  "Cross-Origin-Resource-Policy": "cross-origin",
};

const assets = new Map([
  ...(bannerMedia as { media: Array<{ id: string; title: string; kind: "image" | "video" }> }).media
    .map((asset) => [asset.id, { ...asset, kind: asset.kind }] as const),
  ...(bannerMedia as { audio: Array<{ id: string; title: string }> }).audio
    .map((track) => [track.id, { ...track, kind: "audio" as const }] as const),
]);

function jsonError(status: number, error: string) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request) => {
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

  try {
    const upstream = await fetch(
      `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`,
      {
        method: request.method,
        headers: upstreamHeaders,
        redirect: "follow",
        signal: AbortSignal.timeout(30_000),
      },
    );

    const contentType = upstream.headers.get("Content-Type")?.split(";")[0].trim() ?? "";
    if (!upstream.ok && upstream.status !== 206 && upstream.status !== 416) {
      return jsonError(502, `upstream-${upstream.status}`);
    }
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
    headers.set("Cache-Control", "private, max-age=3600");
    headers.set("X-Content-Type-Options", "nosniff");
    for (const name of ["Accept-Ranges", "Content-Length", "Content-Range", "ETag", "Last-Modified"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }

    return new Response(request.method === "HEAD" ? null : upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch (error) {
    console.error("Banner media proxy failed", fileId, error);
    return jsonError(502, "media-stream-unavailable");
  }
});
