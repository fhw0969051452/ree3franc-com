import { describe, expect, it, vi } from "vitest";
import { fetchActus } from "@/lib/actusApi";

const config = {
  primaryBase: "https://primary.example/functions/v1/api",
  backupBase: "https://backup.example",
  backupKey: "public-test-key",
};

describe("Actus API fallback", () => {
  it("uses the primary API when it succeeds", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("primary"));

    const response = await fetchActus("/news/home", undefined, config, fetcher);

    expect(await response.text()).toBe("primary");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith(
      "https://primary.example/functions/v1/api/news/home",
      undefined,
    );
  });

  it("retries a failed primary request against the configured backup", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(new Response("backup"));

    const response = await fetchActus("/news/home", undefined, config, fetcher);

    expect(await response.text()).toBe("backup");
    const [backupUrl, options] = fetcher.mock.calls[1];
    const headers = new Headers(options.headers);
    expect(backupUrl).toBe("https://backup.example/functions/v1/actus-backup/news/home");
    expect(headers.get("apikey")).toBe(config.backupKey);
    expect(headers.get("authorization")).toBe(`Bearer ${config.backupKey}`);
  });

  it("uses the backup when the primary API is unreachable", async () => {
    const fetcher = vi.fn()
      .mockRejectedValueOnce(new TypeError("network unavailable"))
      .mockResolvedValueOnce(new Response("backup"));

    const response = await fetchActus("/news/home", undefined, config, fetcher);

    expect(await response.text()).toBe("backup");
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("does not call the backup when no backup key is configured", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("", { status: 503 }));

    const response = await fetchActus(
      "/news/home",
      undefined,
      { ...config, backupKey: "" },
      fetcher,
    );

    expect(response.status).toBe(503);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("does not start a fallback after the caller aborts", async () => {
    const abort = new DOMException("Aborted", "AbortError");
    const fetcher = vi.fn().mockRejectedValue(abort);

    await expect(fetchActus("/news/home", undefined, config, fetcher)).rejects.toBe(abort);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
