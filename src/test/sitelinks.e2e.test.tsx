import { describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { Footer } from "@/components/Footer";
import { LocaleProvider } from "@/contexts/LocaleContext";
import playerArtwork from "@/assets/player/wolves-glass-player.jpg.asset.json";

vi.mock("@/lib/siteAppearance", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/siteAppearance")>();
  return { ...actual, loadSiteTheme: vi.fn().mockResolvedValue(undefined) };
});

// Minimal in-memory routing harness — simulates a click on each footer link
// and asserts the router lands on the exact internal URL.

const InternalSitelinks: Array<[RegExp, string]> = [
  [/^Central$/i, "/"],
  [/^\^\^=\^\^$/i, "/moments"],
  [/^Monde$/i, "/monde"],
  [/^Cinéma$/i, "/cinema"],
  [/^Bientôt -o- Nouveautés$/i, "/prochainement"],
  [/^Sélection$/i, "/selection"],
  [/^Centralc20158$/i, "/studio-ia"],
  [/^Actus$/i, "/actus"],
  [/^Magasin$/i, "/magasin"],
  [/^Contact$/i, "/nous-ecrire"],
  [/^Classement$/i, "/podium"],
];

function AppUnderTest({ path }: { path: string }) {
  return (
    <MemoryRouter initialEntries={[path]}>
      <LocaleProvider><Routes>
        <Route path="/" element={<div><h1>route:/</h1><Footer /></div>} />
        <Route path="/monde" element={<div><h1>route:/monde</h1><Footer /></div>} />
        <Route path="/magasin" element={<div><h1>route:/magasin</h1><Footer /></div>} />
        <Route path="/prochainement" element={<div><h1>route:/prochainement</h1><Footer /></div>} />
        <Route path="/moments" element={<div><h1>route:/moments</h1><Footer /></div>} />
        <Route path="/cinema" element={<div><h1>route:/cinema</h1><Footer /></div>} />
        <Route path="/actus" element={<div><h1>route:/actus</h1><Footer /></div>} />
        <Route path="/selection" element={<div><h1>route:/selection</h1><Footer /></div>} />
        <Route path="/studio-ia" element={<div><h1>route:/studio-ia</h1><Footer /></div>} />
        <Route path="/nous-ecrire" element={<div><h1>route:/nous-ecrire</h1><Footer /></div>} />
        <Route path="/podium" element={<div><h1>route:/podium</h1><Footer /></div>} />
      </Routes></LocaleProvider>
    </MemoryRouter>
  );
}

describe("E2E — footer navigation", () => {
  it.each(InternalSitelinks)("clicking %s navigates to %s (no _blank)", async (label, path) => {
    const user = (await import("@testing-library/react")).fireEvent;
    const { unmount } = render(<AppUnderTest path="/" />);
    const link = screen.getAllByRole("link", { name: label })[0];
    expect(link.getAttribute("href")).toBe(path);
    expect(link).not.toHaveAttribute("target", "_blank");
    user.click(link, { button: 0 });
    expect(await screen.findByRole("heading", { name: `route:${path}` })).toBeInTheDocument();
    unmount();
  });

  it("uses Loups nacrés inside the movable footer banner", () => {
    render(<AppUnderTest path="/" />);
    const restore = screen.queryByTestId("footer-video-restore");
    if (restore) fireEvent.click(restore);
    expect(screen.getByTestId("footer-draggable-video").querySelector("img")?.getAttribute("src")).toBe(playerArtwork.url);
  });

  it("keeps an MP3 restore control visible when the floating banner is dismissed", () => {
    localStorage.setItem("ree3franc.footer-banner.floating-v3", "1");
    localStorage.setItem("ree3franc.footer-video.dismissed.v1", "1");
    const { unmount } = render(<AppUnderTest path="/" />);
    try {
      const banner = screen.getByTestId("footer-draggable-video");
      expect(banner).toHaveClass("opacity-0");
      fireEvent.click(screen.getByTestId("footer-banner-music-restore-hidden"));

      expect(banner).toHaveClass("opacity-100");
      expect(screen.queryByTestId("footer-banner-music-restore-hidden")).not.toBeInTheDocument();
      expect(screen.getByTestId("footer-banner-audio-player")).toBeInTheDocument();
    } finally {
      unmount();
      localStorage.removeItem("ree3franc.footer-banner.floating-v3");
      localStorage.removeItem("ree3franc.footer-video.dismissed.v1");
    }
  });

  it("seeks the public playlist and exposes volume, mute, and dismissal controls", () => {
    render(<AppUnderTest path="/" />);
    const audio = screen.getByTestId("footer-banner-music") as HTMLAudioElement;
    expect(audio.getAttribute("src")).toContain("/audio/banner/");
    expect(audio).toHaveAttribute("controlsList", "nodownload");
    expect(audio.muted).toBe(false);
    expect(screen.getByTestId("footer-banner-audio-seek")).toBeInTheDocument();
    expect(screen.getByTestId("footer-banner-audio-volume")).toBeInTheDocument();
    expect(screen.getByTestId("footer-banner-audio-select")).toBeInTheDocument();

    Object.defineProperty(audio, "duration", { configurable: true, value: 180 });
    fireEvent.loadedMetadata(audio);
    const seek = screen.getByTestId("footer-banner-audio-seek") as HTMLInputElement;
    fireEvent.change(seek, { target: { value: "42" } });
    expect(audio.currentTime).toBe(42);
    expect(seek.value).toBe("42");

    fireEvent.click(screen.getByTestId("footer-banner-music-mute"));
    expect(audio.muted).toBe(true);
    fireEvent.click(screen.getByTestId("footer-banner-music-mute"));
    expect(audio.muted).toBe(false);

    const select = screen.getByTestId("footer-banner-audio-select") as HTMLSelectElement;
    const nextTrackId = Array.from(select.options).find((option) => option.value !== select.value)?.value;
    expect(nextTrackId).toBeDefined();
    fireEvent.change(select, { target: { value: nextTrackId } });
    expect(audio.getAttribute("src")).toContain(`/audio/banner/${nextTrackId}.mp3`);

    const activeTrackId = select.value;
    fireEvent.error(audio);
    expect(screen.getByTestId("footer-banner-audio-error")).toBeInTheDocument();
    expect(select.value).toBe(activeTrackId);

    fireEvent.click(screen.getByTestId("footer-banner-music-dismiss"));
    expect(screen.getByTestId("footer-banner-music-restore")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("footer-banner-music-restore"));
    expect(screen.getByTestId("footer-banner-music-mute")).toBeInTheDocument();
  });

  it("opens the floating real-time audio console", () => {
    render(<AppUnderTest path="/" />);
    fireEvent.click(screen.getByTestId("footer-banner-audio-console-toggle"));

    expect(screen.getByTestId("footer-banner-audio-console")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Égaliseur" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("tab", { name: "Timbre" }));
    expect(screen.getByLabelText("Effet de timbre")).toBeInTheDocument();
    expect(screen.getByLabelText("Intensité du timbre")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Master" }));
    expect(screen.getByLabelText("Limiteur anti-saturation")).toBeInTheDocument();
  });
});
