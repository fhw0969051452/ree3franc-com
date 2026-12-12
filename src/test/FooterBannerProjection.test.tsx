import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Footer } from "@/components/Footer";
import { LocaleProvider } from "@/contexts/LocaleContext";

const projectionFixtures = vi.hoisted(() => ({
  countBannerVideos: vi.fn(() => 1),
  pickMultiVideos: vi.fn((): Array<{ id: string; kind: "video"; name: string; url: string }> => []),
  resolveBannerMediaUrl: vi.fn(async (media: { url?: string }) => media.url),
}));

vi.mock("@/lib/footerBannerMedia", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/footerBannerMedia")>();
  return { ...actual, ...projectionFixtures };
});

vi.mock("@/lib/siteAppearance", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/siteAppearance")>();
  return { ...actual, loadSiteTheme: vi.fn().mockResolvedValue(undefined) };
});

function FooterUnderTest() {
  return (
    <MemoryRouter initialEntries={["/"]}>
      <LocaleProvider>
        <Footer />
      </LocaleProvider>
    </MemoryRouter>
  );
}

describe("floating banner video projections", () => {
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("keeps both secondary videos inside the floating MP3 banner", async () => {
    vi.useFakeTimers();
    projectionFixtures.countBannerVideos.mockReturnValue(3);
    projectionFixtures.pickMultiVideos.mockReturnValue([
      { id: "projection-1", kind: "video", name: "Clip 1", url: "/clip-1.mp4" },
      { id: "projection-2", kind: "video", name: "Clip 2", url: "/clip-2.mp4" },
    ]);
    projectionFixtures.resolveBannerMediaUrl.mockImplementation(async (media) => media.url);
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const pausedMedia = new Set<HTMLMediaElement>();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (this: HTMLMediaElement) {
      pausedMedia.add(this);
    });
    localStorage.setItem("ree3franc.footer-banner.floating-v3", "1");
    localStorage.setItem("ree3franc.footer-video.dismissed.v1", "0");

    render(<FooterUnderTest />);
    fireEvent.click(screen.getByTestId("footer-banner-projection-toggle"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(90_000);
    });

    const pair = screen.getByTestId("footer-banner-projection-pair");
    const banner = screen.getByTestId("footer-draggable-video");
    expect(banner.contains(pair)).toBe(true);
    const videos = within(pair).getAllByTestId(/^banner-multi-video-/);
    expect(videos).toHaveLength(2);

    fireEvent.click(screen.getByTestId("footer-banner-media-toggle"));
    await act(async () => { await Promise.resolve(); });
    expect(videos.every((video) => pausedMedia.has(video as HTMLMediaElement))).toBe(true);
  });
});
