import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  idbGet: vi.fn(),
  limit: vi.fn(),
}));

vi.mock("@/lib/animeCache", () => ({ idbGet: mocks.idbGet, idbSet: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({ select: () => ({ eq: () => ({ order: () => ({ limit: mocks.limit }) }) }) }),
  },
}));

import { fetchCloudTracks, getStoredCloudTracks } from "@/lib/musicLibrary";

describe("music library branding", () => {
  it("renames only the old library label, including the offline fallback", async () => {
    const stored = [
      { id: "1", title: "One", artist: "Bibliothèque Central 20158", genre: "pop", url: "one", source: "cloud" },
      { id: "2", title: "Two", artist: "An artist", genre: "pop", url: "two", source: "cloud" },
    ];
    mocks.idbGet.mockResolvedValue(stored);
    mocks.limit.mockResolvedValue({ data: null, error: new Error("offline") });

    const expected = [{ ...stored[0], artist: "Bibliothèque GTGWHTE" }, stored[1]];
    expect(await getStoredCloudTracks()).toEqual(expected);
    expect(await fetchCloudTracks()).toEqual(expected);
    expect(stored[0].artist).toBe("Bibliothèque Central 20158");
  });
});
