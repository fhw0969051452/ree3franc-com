import { describe, expect, it, vi } from "vitest";
import { BACKUP_KEY, BACKUP_URL, fetchActus } from "@/lib/actusApi";

const config = {
  primaryBase: "https://primary.example/functions/v1/api",
  backupBase: "https://backup.example",
  backupKey: "public-test-key",
};

describe("Actus API fallback", () => {
  it("uses the backup Supabase anon key for the active relay", () => {
    expect(BACKUP_URL).toBe("https://yyicrucipesxrjonhjvg.supabase.co");
    expect(BACKUP_KEY).toMatch(/^eyJ[a-zA-Z0-9_-]+\./);
  });

  it("uses the primary API when it succeeds", async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({ source: "primary" }));

    const response = await fetchActus("/news/home", undefined, config, fetcher);

    expect(await response.json()).toEqual({ source: "primary" });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith(
      "https://primary.example/functions/v1/api/news/home",
      undefined,
    );
  });

  it("retries a failed primary request against the configured backup", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(Response.json({ source: "backup" }));

    const response = await fetchActus("/news/home", undefined, config, fetcher);

    expect(await response.json()).toEqual({ source: "backup" });
    const [backupUrl, options] = fetcher.mock.calls[1];
    const headers = new Headers(options.headers);
    expect(backupUrl).toBe("https://backup.example/functions/v1/actus-backup/news/home");
    expect(headers.get("apikey")).toBe(config.backupKey);
    expect(headers.get("authorization")).toBe(`Bearer ${config.backupKey}`);
  });

  it("uses the backup when the primary API is unreachable", async () => {
    const fetcher = vi.fn()
      .mockRejectedValueOnce(new TypeError("network unavailable"))
      .mockResolvedValueOnce(Response.json({ source: "backup" }));

    const response = await fetchActus("/news/home", undefined, config, fetcher);

    expect(await response.json()).toEqual({ source: "backup" });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("uses the public backup without authentication when no key is configured", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(Response.json({ source: "backup" }));

    const response = await fetchActus(
      "/news/home",
      { headers: { Authorization: "Bearer primary-only", apikey: "primary-only" } },
      { ...config, backupKey: "" },
      fetcher,
    );

    expect(await response.json()).toEqual({ source: "backup" });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(new Headers(fetcher.mock.calls[1][1].headers).has("apikey")).toBe(false);
    expect(new Headers(fetcher.mock.calls[1][1].headers).has("authorization")).toBe(false);
  });

  it("falls back when the primary host returns an HTML app shell with status 200", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response("<!doctype html><html></html>", {
        status: 200,
        headers: { "content-type": "text/html" },
      }))
      .mockResolvedValueOnce(Response.json({ source: "backup" }));

    const response = await fetchActus("/news/home", undefined, config, fetcher);

    expect(await response.json()).toEqual({ source: "backup" });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("does not return an HTML success when the backup is unreachable", async () => {
    const backupError = new TypeError("backup unavailable");
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response("<!doctype html>", {
        status: 200,
        headers: { "content-type": "text/html" },
      }))
      .mockRejectedValueOnce(backupError);

    await expect(fetchActus("/news/home", undefined, config, fetcher)).rejects.toBe(backupError);
  });

  it("does not start a fallback after the caller aborts", async () => {
    const abort = new DOMException("Aborted", "AbortError");
    const fetcher = vi.fn().mockRejectedValue(abort);

    await expect(fetchActus("/news/home", undefined, config, fetcher)).rejects.toBe(abort);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
