import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { ServiceBannerBackdrop } from "@/components/ServiceBannerBackdrop";
import { SELECTION_BANNER_MEDIA } from "@/lib/selectionBannerMedia";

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
  it("contains only three clips in the requested man / black / white order", () => {
    expect(SELECTION_BANNER_MEDIA.map(clip => clip.id)).toEqual(["vitrine-services-01", "vitrine-services-02", "vitrine-services-03", "vitrine-services-04", "vitrine-services-05"]);
    expect(new Set(SELECTION_BANNER_MEDIA.map(clip => clip.src)).size).toBe(5);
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

  it("advances at the real end through the five clips then returns to the first", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const { container } = render(<ServiceBannerBackdrop />);
    const initial = container.querySelector("video");
    if (!initial) throw new Error("Missing initial video");
    fireEvent.loadedData(initial);
    for (const index of [1, 2, 3, 4, 0]) {
      const current = container.querySelector("video.premium-media-current");
      if (!current) throw new Error("Missing current video");
      fireEvent.ended(current);
      const pending = container.querySelector("video.premium-media-pending");
      if (!pending) throw new Error("Missing next video");
      expect(pending.getAttribute("src")).toBe(SELECTION_BANNER_MEDIA[index].src);
      play.mockClear();
      fireEvent.loadedData(pending);
      expect(container.querySelector(".premium-media-outgoing")).toBe(current);
      expect(play.mock.contexts).not.toContain(current);
      act(() => vi.advanceTimersByTime(1000));
    }
    play.mockRestore();
  });
});