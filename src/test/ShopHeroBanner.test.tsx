import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShopHeroBanner } from "@/components/ShopHeroBanner";

describe("bannière multimarket du magasin", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("présente un visuel multimarket sans vidéo, ancien texte ni commandes", () => {
    render(<ShopHeroBanner />);

    const banner = screen.getByRole("img", { name: "Visuels multimarket originaux de Central 20158" });
    const image = screen.getByTestId("shop-hero-banner-image");

    expect(banner).toBeInTheDocument();
    expect(image).toHaveAttribute("src", "/multimarket-banner-image-01.svg");
    expect(document.querySelector("video")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText(/soldes|livraison|anime|central market/i)).not.toBeInTheDocument();
  });

  it("alterne uniquement les images multimarket sans contrôles de navigation", () => {
    vi.useFakeTimers();
    render(<ShopHeroBanner />);

    act(() => vi.advanceTimersByTime(7200));
    expect(screen.getByTestId("shop-hero-banner-image")).toHaveAttribute("src", "/multimarket-banner-image-02.svg");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(7200));
    expect(screen.getByTestId("shop-hero-banner-image")).toHaveAttribute("src", "/multimarket-banner-image-03.svg");
  });
});
