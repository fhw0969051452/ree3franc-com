import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { BackgroundVideoSelectionPanel } from "@/components/BackgroundVideoSelectionPanel";
import { getSelectedVideoIds } from "@/lib/backgroundVideoSelection";

vi.mock("@/lib/backgroundSlideshowConfig", () => ({
  BACKGROUND_SLIDESHOW_EVENT: "background-config",
  getConfiguredBackgroundScenes: () => [
    { id: "a", label: "A", url: "/a.mp4", poster: "" },
    { id: "b", label: "B", url: "/b.mp4", poster: "" },
    { id: "c", label: "C", url: "/c.mp4", poster: "" },
  ],
  loadBackgroundSlideshowConfig: () => Promise.resolve(),
}));
vi.mock("@/components/BackgroundMediaPreview", () => ({ default: () => null }));

describe("Background video selection", () => {
  beforeEach(() => localStorage.clear());
  it("chooses one or several videos locally and requests playback", () => {
    const play = vi.fn();
    render(<BackgroundVideoSelectionPanel locale="fr" onPlay={play} />);
    fireEvent.click(screen.getByRole("button", { name: "Afficher A seule" }));
    expect(getSelectedVideoIds("fr")).toEqual(["a"]);
    fireEvent.click(screen.getAllByRole("button", { name: "Ajouter" })[0]);
    expect(getSelectedVideoIds("fr")).toEqual(["a", "b"]);
    expect(play).toHaveBeenCalledTimes(2);
  });
});
