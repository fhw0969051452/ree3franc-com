import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { ServiceBannerBackdrop } from "@/components/ServiceBannerBackdrop";
import { RETIRED_SELECTION_BACKDROP, SELECTION_BANNER_MEDIA, SERVICE_CARD_CLIPS } from "@/lib/selectionBannerMedia";

vi.mock("@/lib/siteSound", () => ({ useSiteVideoRef: () => () => undefined }));
vi.mock("@/lib/premiumMediaPrefs", () => ({ useMediaPreferences: () => ({ tranquil: false, transition: "fade", focal: {} }) }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(private callback: IntersectionObserverCallback) {}
    observe(element: Element) { this.callback([{ isIntersecting: true, target: element } as IntersectionObserverEntry], this as unknown as IntersectionObserver); }
    disconnect() {}
  });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("Selection service backdrop", () => {
  it("places video 1 under Contact and videos 2 and 3 under Partners", () => {
    expect(SELECTION_BANNER_MEDIA.map(clip => clip.id)).toEqual(["vitrine-services-09", "vitrine-services-10"]);
    expect(SERVICE_CARD_CLIPS.map(clip => clip.id)).toEqual(["vitrine-services-03", "vitrine-services-01", "vitrine-services-07", "vitrine-services-08"]);
  });

  it("does not send the replaced Partners clips to Moments", () => {
    const retiredIds = RETIRED_SELECTION_BACKDROP.map(clip => clip.id);
    expect(retiredIds).not.toContain("vitrine-services-06");
    expect(retiredIds).not.toContain("vitrine-services-02");
  });

  it("plays silently and does not change before the video ends", () => {
    const { container } = render(<ServiceBannerBackdrop />);
    const video = container.querySelector("video");
    if (!video) throw new Error("Missing video");
    fireEvent.loadedData(video);
    expect(video.muted).toBe(true);
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    Object.defineProperty(video, "ended", { value: true, configurable: true });
    fireEvent.canPlay(video);
    expect(play).not.toHaveBeenCalled();
    play.mockRestore();
    act(() => vi.advanceTimersByTime(60000));
    expect(container.querySelector(".premium-media-current")?.getAttribute("src")).toBe(SELECTION_BANNER_MEDIA[0].src);
  });

  it("advances from video 2 to video 3 only after the native ending", async () => {
    vi.useRealTimers();
    const { container } = render(<ServiceBannerBackdrop />);
    const first = container.querySelector("video");
    if (!first) throw new Error("Missing video 2");
    fireEvent.loadedData(first);
    await waitFor(() => expect(container.querySelector(".premium-media-current")?.getAttribute("src")).toBe(SELECTION_BANNER_MEDIA[0].src));
    fireEvent.ended(container.querySelector(".premium-media-current")!);
    await waitFor(() => expect(container.querySelector(".premium-media-pending")?.getAttribute("src")).toBe(SELECTION_BANNER_MEDIA[1].src));
    fireEvent.loadedData(container.querySelector(".premium-media-pending")!);
    await waitFor(() => expect(container.querySelector(".premium-media-current")?.getAttribute("src")).toBe(SELECTION_BANNER_MEDIA[1].src));
  });

});