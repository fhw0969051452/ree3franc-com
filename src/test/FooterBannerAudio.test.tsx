import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { Footer } from "@/components/Footer";
import { LocaleProvider } from "@/contexts/LocaleContext";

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

describe("floating banner audio playback control", () => {
  it("keeps the pause control during buffering and ignores a stale play result after pausing", async () => {
    localStorage.setItem("ree3franc.footer-banner.floating-v3", "1");
    localStorage.setItem("ree3franc.footer-video.dismissed.v1", "0");
    let resolvePlay: (() => void) | undefined;
    let audio: HTMLAudioElement | null = null;
    let isPaused = false;
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (this: HTMLMediaElement) {
      if (this.tagName === "AUDIO") {
        return new Promise<void>((resolve) => { resolvePlay = resolve; });
      }
      return Promise.resolve();
    });
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (this: HTMLMediaElement) {
      if (this === audio) isPaused = true;
    });
    const { unmount } = render(<FooterUnderTest />);
    try {
      audio = screen.getByTestId("footer-banner-music") as HTMLAudioElement;
      Object.defineProperty(audio, "paused", { configurable: true, get: () => isPaused });
      expect(resolvePlay).toBeDefined();
      const playButton = screen.getByTestId("footer-banner-audio-play");

      fireEvent.play(audio);
      fireEvent.waiting(audio);
      expect(playButton).toHaveAttribute("aria-label", "Mettre en pause");

      fireEvent.click(playButton);
      expect(playButton).toHaveAttribute("aria-label", "Lire la musique");

      await act(async () => {
        resolvePlay?.();
        await Promise.resolve();
      });
      expect(playButton).toHaveAttribute("aria-label", "Lire la musique");
    } finally {
      unmount();
      play.mockRestore();
      pause.mockRestore();
      localStorage.removeItem("ree3franc.footer-banner.floating-v3");
      localStorage.removeItem("ree3franc.footer-video.dismissed.v1");
    }
  });
});
