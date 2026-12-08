import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { ServiceBannerBackdrop } from "@/components/ServiceBannerBackdrop";
import { SELECTION_BANNER_MEDIA, SERVICE_CARD_CLIPS } from "@/lib/selectionBannerMedia";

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
    expect(SELECTION_BANNER_MEDIA.map(clip => clip.id)).toEqual(["vitrine-services-06", "vitrine-services-02"]);
    expect(SERVICE_CARD_CLIPS.map(clip => clip.id)).toEqual(["vitrine-services-07", "vitrine-services-04", "vitrine-services-01", "vitrine-services-03"]);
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

});