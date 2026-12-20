import { describe, expect, it, vi } from "vitest";
import { loadChannelData } from "@/lib/channelData";

describe("channel data fallback", () => {
  it("loads the public backup directly", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ channels: [], items: [] })));
    const result = await loadChannelData(fetcher);
    expect(result).toEqual({ channels: [], items: [] });
    expect(fetcher).toHaveBeenCalledOnce();
    expect(fetcher.mock.calls[0][0]).toContain("/actus-backup/channels");
  });

  it("reports relay failures", async () => {
    await expect(loadChannelData(vi.fn().mockResolvedValue(new Response("", { status: 503 })))).rejects.toThrow("503");
  });
});
