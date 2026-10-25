import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShopHeroBanner } from "@/components/ShopHeroBanner";

describe("bannière multimarket du magasin", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("présente le nouveau visuel vidéo sans ancien texte ni contrôles superposés", () => {
    render(<ShopHeroBanner />);

    const banner = screen.getByRole("img", { name: "Visuel animé original de la marketplace Central 20158" });
    const video = screen.getByTestId("shop-hero-banner-video") as HTMLVideoElement;

    expect(banner).toHaveAttribute("aria-label", "Visuel animé original de la marketplace Central 20158");
    expect(video).toHaveAttribute("src", "/multimarket-banner-motion.mp4");
    expect(video).toHaveAttribute("poster", "/multimarket-banner-image-01.svg");
    expect(video).toHaveAttribute("autoplay");
    expect(video.muted).toBe(true);
    expect(video).not.toHaveAttribute("controls");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText(/soldes|livraison|anime|central market/i)).not.toBeInTheDocument();
  });

  it("alterne les créations image et vidéo sans contrôles de navigation", () => {
    vi.useFakeTimers();
    render(<ShopHeroBanner />);

    act(() => vi.advanceTimersByTime(7200));
    expect(screen.getByTestId("shop-hero-banner-image")).toHaveAttribute("src", "/multimarket-banner-image-02.svg");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(7200));
    expect(screen.getByTestId("shop-hero-banner-image")).toHaveAttribute("src", "/multimarket-banner-image-03.svg");
  });
});
