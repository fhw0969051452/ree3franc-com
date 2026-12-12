import { render, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import { ConnectionBackgroundSlideshow } from "@/components/ConnectionBackgroundSlideshow";
import { LOGIN_BRAND_POSTER_URL, LOGIN_BRAND_VIDEO_URL } from "@/lib/loginMedia";

vi.mock("@/lib/footerBannerMedia", () => ({
  BANNER_MEDIA_EVENT: "banner-media",
  getBannerMediaState: () => ({ items: [] }),
  loadBannerMedia: vi.fn(),
  resolveBannerMediaUrl: vi.fn(),
}));

vi.mock("@/lib/backgroundVideos", () => ({
  DEFAULT_BACKGROUND_VIDEO_ID: "bg-default",
  getBackgroundVideoSequence: () => [],
}));

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "fr" }),
}));

describe("connection background video", () => {
  it("starts with the current login brand video and its matching poster", async () => {
    vi.stubGlobal("IntersectionObserver", class {
      observe() {}
      disconnect() {}
    });

    const { container } = render(<ConnectionBackgroundSlideshow />);
    await waitFor(() => {
      expect(container.querySelector('video[data-current="true"]')).toHaveAttribute("src", LOGIN_BRAND_VIDEO_URL);
    });
    expect(container.querySelector('video[data-current="true"]')).toHaveAttribute("poster", LOGIN_BRAND_POSTER_URL);
    expect(container.querySelector('video[data-brand-video="true"]')).toBeInTheDocument();
  });
});
