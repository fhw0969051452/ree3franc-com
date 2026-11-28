import { describe, expect, it, vi } from "vitest";
import bannerMedia from "../../supabase/functions/_shared/bannerMedia.json";
import { createBannerMediaProxy } from "../../supabase/functions/_shared/bannerMediaProxy";

describe("banner media proxy", () => {
  it("streams only listed assets and forwards byte ranges", async () => {
    const trackId = bannerMedia.audio[0].id;
    const fetcher = vi.fn<typeof fetch>(async (_input, init) => {
      expect(init?.method).toBe("GET");
      expect(new Headers(init?.headers).get("Range")).toBe("bytes=0-99");
      return new Response("audio bytes", {
        status: 206,
        headers: {
          "Content-Type": "audio/mpeg",
          "Content-Range": "bytes 0-99/1000",
          "Accept-Ranges": "bytes",
        },
      });
    });
    const proxy = createBannerMediaProxy(bannerMedia, fetcher);
    const response = await proxy(new Request(`https://example.test/api/banner-media/${trackId}`, {
      headers: { Range: "bytes=0-99" },
    }));

    expect(response.status).toBe(206);
    expect(response.headers.get("Content-Type")).toBe("audio/mpeg");
    expect(response.headers.get("Content-Range")).toBe("bytes 0-99/1000");
    expect(response.headers.get("Content-Disposition")).toContain("inline");
    expect(await response.text()).toBe("audio bytes");
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it("rejects unknown assets without contacting Drive", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const proxy = createBannerMediaProxy(bannerMedia, fetcher);
    const response = await proxy(new Request("https://example.test/api/banner-media/not-allowed"));

    expect(response.status).toBe(404);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects non-media responses from Drive", async () => {
    const trackId = bannerMedia.audio[0].id;
    const proxy = createBannerMediaProxy(bannerMedia, async () =>
      new Response("<html>sign in</html>", { headers: { "Content-Type": "text/html" } }));
    const response = await proxy(new Request(`https://example.test/api/banner-media/${trackId}`));

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "upstream-unexpected-media-type" });
  });
});
