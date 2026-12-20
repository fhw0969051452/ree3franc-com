import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { BackgroundQuickControls } from "@/components/BackgroundQuickControls";
import { getImageSlideshowPlaying, readImageSlideshowDuration } from "@/lib/gtgwhteBackgrounds";
import { isBackgroundVideoPlaying } from "@/lib/backgroundVideos";

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "fr" }) }));
vi.mock("@/components/BackgroundVideoPicker", () => ({ default: () => <button>Choisir les médias</button> }));

describe("Appearance background controls", () => {
  beforeEach(() => localStorage.clear());
  it("offers immediate image and video controls and a media picker", () => {
    render(<MemoryRouter><BackgroundQuickControls /></MemoryRouter>);
    expect(screen.getByRole("button", { name: "Choisir les médias" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Images : pause" }));
    expect(getImageSlideshowPlaying()).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Vidéos : lecture" }));
    expect(isBackgroundVideoPlaying("/")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Images : lecture" }));
    expect(getImageSlideshowPlaying()).toBe(true);
    expect(isBackgroundVideoPlaying("/")).toBe(false);
  });

  it("saves the background image duration independently", () => {
    render(<MemoryRouter><BackgroundQuickControls /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText("Durée des images de fond (secondes)"), { target: { value: "30" } });
    fireEvent.click(screen.getByRole("button", { name: "OK" }));
    expect(readImageSlideshowDuration()).toBe(30_000);
  });
});
